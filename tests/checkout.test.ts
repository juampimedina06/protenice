import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { attemptFor, clearError, fingerprint, newKey, parseDraft, reportErrors, sendOrder, sendVote } from '../src/lib/checkout';

const FORM = { nom: 'Ana', tel: '3515550001', calle: 'Calle 123', nota: '' };
const CART = { 'h|choco|q': 2, 'h|cookies|m': 1 };
const answer = (status: number, body: unknown) => (async () => Response.json(body, { status })) as typeof fetch;
const ORDER = {
  idempotencyKey: newKey(), name: 'Ana', phone: '3515550001', mode: 'r' as const, address: '', note: '',
  items: CART, expectedTotal: 33840, website: '',
};

describe('checkout attempt', () => {
  it('keeps the key across retries and reloads, and renews it when anything changes', () => {
    let count = 0;
    const generate = () => `key-${(count += 1)}`;
    const first = attemptFor(null, fingerprint(CART, 'r', FORM), generate);
    const reloaded = parseDraft(JSON.stringify({ form: FORM, attempt: first }));
    assert.deepEqual(reloaded.form, FORM);
    const reordered = { 'h|cookies|m': 1, 'h|choco|q': 2 };
    assert.equal(attemptFor(reloaded.attempt, fingerprint(reordered, 'r', reloaded.form), generate).key, first.key);
    for (const changed of [
      fingerprint({ ...CART, 'h|choco|q': 3 }, 'r', FORM),
      fingerprint(CART, 'd', FORM),
      fingerprint(CART, 'r', { ...FORM, tel: '3515550002' }),
      fingerprint(CART, 'r', { ...FORM, nota: 'timbre' }),
    ]) {
      assert.notEqual(attemptFor(first, changed, generate).key, first.key);
    }
    // After success the attempt is cleared, so the next order gets its own key.
    assert.notEqual(attemptFor(null, first.fingerprint, generate).key, first.key);
    assert.deepEqual(parseDraft('{bad').attempt, null);
  });

  it('confirms only what the server saved', async () => {
    const saved = { number: 3, total: 33840, shippingCost: 0, replayed: false, lines: [] };
    assert.deepEqual(await sendOrder(ORDER, answer(200, { order: saved })), { kind: 'ok', order: saved });
    assert.deepEqual(await sendOrder(ORDER, answer(200, {})), { kind: 'unknown' });
    const changed = { error: { code: 'price_changed', message: 'x' }, total: 40000 };
    assert.deepEqual(await sendOrder(ORDER, answer(409, changed)), { kind: 'price_changed', total: 40000 });
    const closed = { error: { code: 'store_closed', message: 'Cerrado' } };
    assert.deepEqual(await sendOrder(ORDER, answer(409, closed)), { kind: 'rejected', code: 'store_closed', message: 'Cerrado' });
    assert.deepEqual(await sendOrder(ORDER, answer(503, closed)), { kind: 'unknown' });
  });

  it('treats a lost connection or a timeout as unknown', async () => {
    const offline = (async () => { throw new TypeError('fetch failed'); }) as typeof fetch;
    assert.deepEqual(await sendOrder(ORDER, offline), { kind: 'unknown' });
    const hanging = ((_url: unknown, init: RequestInit) =>
      new Promise((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new Error('aborted'))))) as typeof fetch;
    assert.deepEqual(await sendOrder(ORDER, hanging, 20), { kind: 'unknown' });
    assert.equal(await sendVote('menta', answer(200, { ok: true })), null);
    assert.match((await sendVote('menta', offline))!, /No pudimos guardar tu voto/);
  });
});

describe('form errors', () => {
  it('count as a new report only when submitting, so typing never moves focus', () => {
    const submitted = reportErrors({ errors: {}, report: 0 }, { nom: 'Falta', tel: 'Falta' });
    const typing = clearError(submitted, 'nom');
    assert.equal(typing.errors.nom, undefined);
    assert.equal(typing.errors.tel, 'Falta');
    assert.equal(typing.report, submitted.report);
    assert.equal(clearError(typing, 'nom'), typing);
    assert.equal(reportErrors(typing, { tel: 'Falta' }).report, submitted.report + 1);
  });
});
