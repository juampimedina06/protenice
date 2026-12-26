import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mergeCatalog } from '../src/lib/catalog';
import { handleOrder, type OrderDeps } from '../src/server/orders';
import { catalogRows, fakeSupabase, post } from './fixtures';

const SECRET = 'test-secret';
const ORDER = {
  idempotencyKey: '7b0c2a52-1d7e-4b7f-9b55-6f1e3a1c9a10',
  name: 'Ana Test',
  phone: '351 555 0001',
  mode: 'r',
  address: '',
  note: '',
  items: { 'h|cookies|m': 1, 'h|choco|q': 2 },
  expectedTotal: 33840,
  website: '',
};
const summary = (extra: object = {}) => ({
  data: { number: 12, subtotal: 33840, total: 33840, shipping_cost: 0, replayed: false, ...extra },
  error: null,
});
const raised = (message: string, details?: string) => ({ data: null, error: { message, details, code: 'P0001' } });

function setup(supabase: ReturnType<typeof fakeSupabase>, extra: Partial<OrderDeps> = {}) {
  const logs: unknown[] = [];
  let stale = 0;
  const deps: OrderDeps = {
    env: { SUPABASE_SECRET_KEY: SECRET, VERCEL: '1' },
    service: () => supabase.client,
    catalog: async () => mergeCatalog(catalogRows()),
    onStaleCatalog: () => (stale += 1),
    log: (...args) => logs.push(args),
    ...extra,
  };
  const send = async (body: unknown, headers: Record<string, string> = {}) => {
    const response = await handleOrder(post('/api/orders', body, headers), deps);
    return { status: response.status, body: (await response.json()) as any };
  };
  return { send, logs, stale: () => stale };
}

describe('POST /api/orders', () => {
  it('saves through create_web_order and returns the stored total and lines', async () => {
    const supabase = fakeSupabase(summary());
    const { send } = setup(supabase);
    const result = await send(ORDER, { 'x-vercel-forwarded-for': '203.0.113.7' });
    assert.equal(result.status, 200);
    assert.equal(result.body.order.number, 12);
    assert.equal(result.body.order.total, 33840);
    assert.deepEqual(result.body.order.lines[0], { n: 1, nombre: 'Cookies & Cream', det: '1/2 kg', precio: '$15.120' });
    const [{ fn, args }] = supabase.calls;
    assert.equal(fn, 'create_web_order');
    assert.deepEqual(args.p_items, ORDER.items);
    assert.equal(args.p_address, null);
    assert.match(String(args.p_ip_hash), /^[0-9a-f]{64}$/);
    assert.ok(!JSON.stringify(args).includes('203.0.113.7'));
  });

  it('charges delivery prices and sends the address', async () => {
    const supabase = fakeSupabase(summary({ subtotal: 45360, total: 45360 }));
    const result = await setup(supabase).send({ ...ORDER, mode: 'd', address: 'Calle Falsa 123', expectedTotal: 45360 });
    assert.equal(result.body.order.total, 45360);
    assert.equal(supabase.calls[0].args.p_address, 'Calle Falsa 123');
  });

  it('answers price_changed without creating the order', async () => {
    const supabase = fakeSupabase(raised('empty_order'));
    const api = setup(supabase);
    const result = await api.send({ ...ORDER, expectedTotal: 30000 });
    assert.equal(result.status, 409);
    assert.equal(result.body.error.code, 'price_changed');
    assert.equal(result.body.total, 33840);
    assert.equal(supabase.calls.length, 1);
    assert.deepEqual(supabase.calls[0].args.p_items, {}, 'the probe cannot create anything');
    assert.equal(api.stale(), 1);
  });

  it('returns the saved order when a retry arrives after prices changed', async () => {
    const supabase = fakeSupabase(summary({ subtotal: 30000, total: 30000, replayed: true }));
    const result = await setup(supabase).send({ ...ORDER, expectedTotal: 30000 });
    assert.equal(result.status, 200);
    assert.equal(result.body.order.total, 30000);
    assert.equal(result.body.order.lines[0].precio, null);
  });

  it('maps database codes to statuses and Spanish messages', async () => {
    const cases: [string, number, RegExp, string?][] = [
      ['store_closed', 409, /Cerrado hasta el lunes/],
      ['rate_limited', 429, /Esperá unos minutos/],
      ['item_unavailable', 409, /^Chocolate \(1\/4 kg\) ya no está/, 'h|choco|q'],
      ['insufficient_stock', 409, /stock suficiente de Chocolate \(1\/4 kg\)/, 'choco|q'],
      ['invalid_phone', 422, /WhatsApp/],
    ];
    for (const [code, status, message, details] of cases) {
      const result = await setup(fakeSupabase(raised(code, details))).send(ORDER);
      assert.equal(result.status, status, code);
      assert.equal(result.body.error.code, code);
      assert.match(result.body.error.message, message);
    }
  });

  it('never leaks internals or customer data', async () => {
    const api = setup(fakeSupabase(raised('relation "orders" Ana Test 3515550001', 'secret detail')));
    const result = await api.send(ORDER);
    assert.equal(result.status, 503);
    assert.equal(result.body.error.code, 'unavailable');
    assert.doesNotMatch(JSON.stringify([result.body, api.logs]), /relation|Ana Test|3515550001|secret detail/);
  });

  it('reports an unreachable database or missing configuration as unavailable', async () => {
    assert.equal((await setup(fakeSupabase()).send(ORDER)).status, 503);
    const down = setup(fakeSupabase(), { catalog: async () => { throw new Error('down'); } });
    assert.equal((await down.send(ORDER)).status, 503);
    assert.equal((await setup(fakeSupabase(), { env: {} }).send(ORDER)).status, 503);
  });

  it('rejects anything that is not a small same-origin JSON order', async () => {
    const supabase = fakeSupabase();
    const { send } = setup(supabase);
    const status = async (body: unknown, headers?: Record<string, string>) => (await send(body, headers)).status;
    assert.equal(await status(ORDER, { origin: 'https://evil.test' }), 403);
    assert.equal(await status(ORDER, { 'sec-fetch-site': 'cross-site' }), 403);
    assert.equal(await status(ORDER, { 'content-type': 'text/plain' }), 415);
    assert.equal(await status({ ...ORDER, note: 'x'.repeat(9000) }), 413);
    assert.equal(await status('{'), 400);
    assert.equal(await status({ ...ORDER, total: 1 }), 400);
    assert.equal(await status({ ...ORDER, website: 'spam' }), 400);
    assert.equal(await status({ ...ORDER, idempotencyKey: 'abc' }), 400);
    for (const bad of [
      { name: 'A' }, { phone: '123' }, { mode: 'x' }, { mode: 'd' }, { note: 'x'.repeat(501) },
      { items: {} }, { items: { 'h|choco|q': 0 } }, { items: { 'h|choco|q': '1' } }, { items: { DROP: 1 } },
    ]) {
      assert.equal(await status({ ...ORDER, ...bad }), 422, JSON.stringify(bad));
    }
    assert.equal(supabase.calls.length, 0);
  });
});
