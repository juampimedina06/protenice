import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildSearchRequest,
  finalPrice,
  mapSearchPayload,
  parsePage,
  parseQuery,
  parseSearchResponse,
  parseTransferDiscount,
  supplementsHref,
} from '../src/lib/suplementos';
import { fetchSupplements, fetchTransferDiscount } from '../src/server/suplementos';

const IMAGE = 'https://acdn-us.mitiendanube.com/stores/1/creatina.webp';

const variant = (amount: unknown = 2402500, extra: object = {}) => ({
  id: 10,
  title: '300 g',
  price: { amount, currency: 'ARS' },
  list_price: { amount: 9999900, currency: 'ARS' },
  availability: { available: true },
  ...extra,
});

const product = (extra: object = {}) => ({
  id: 1,
  title: 'Creatina',
  url: 'https://supplier.example/creatina',
  description: 'secret description',
  media: [{ type: 'image', url: IMAGE }],
  variants: [variant()],
  ...extra,
});

const payload = (products: unknown[] = [product()], total = products.length) => ({
  products,
  pagination: { has_next_page: false, total_count: total },
});

const answer = (result: unknown) => JSON.stringify({ jsonrpc: '2.0', id: 1, result });

test('final price applies the transfer discount and the markup, and rounds to whole pesos', () => {
  assert.equal(finalPrice(2402500, 23), 22199);
  assert.equal(finalPrice(125, 0), 2); // $1.50 rounds up
  assert.equal(finalPrice(124, 0), 1);
  assert.equal(finalPrice(100000, 0, 0), 1000);
});

test('mapping keeps only public fields and never the supplier cost or link', () => {
  const page = mapSearchPayload(payload(), 23);
  assert.deepEqual(page, {
    products: [
      { id: '1', title: 'Creatina', image: IMAGE, variants: [{ id: '10', title: '300 g', price: 22199, available: true }] },
    ],
    total: 1,
    pageCount: 1,
  });
  const serialized = JSON.stringify(page);
  for (const secret of ['2402500', '24025', '9999900', 'supplier.example', 'secret description']) {
    assert.ok(!serialized.includes(secret), secret);
  }
});

test('variants without an ARS price are dropped, and so are products left without one', () => {
  const variants = [
    variant(0),
    variant(undefined, { price: undefined }),
    variant(500, { price: { amount: 500, currency: 'USD' } }),
    variant(2402500, { id: 11, availability: { available: false } }),
  ];
  const page = mapSearchPayload(payload([product({ variants }), product({ id: 2, variants: [variant(0)] })]), 23);
  assert.deepEqual(page.products.map((item) => item.id), ['1']);
  assert.deepEqual(page.products[0].variants, [{ id: '11', title: '300 g', price: 22199, available: false }]);
});

test('hidden terms are matched in the title regardless of case', () => {
  const titles = ['OSTARINE 10mg', 'Mk-677 x90', 'Pack SARMs', 'Rad140', 'Creatina'];
  const page = mapSearchPayload(payload(titles.map((title, id) => product({ id, title }))), 23);
  assert.deepEqual(page.products.map((item) => item.title), ['Creatina']);
  assert.equal(page.total, 1);
  assert.equal(mapSearchPayload(payload([product()], 49), 23).pageCount, 3);
});

test('only https images on the supplier CDN are accepted', () => {
  for (const url of [
    'http://acdn-us.mitiendanube.com/a.webp',
    'https://evil.example/a.webp',
    'https://acdn-us.mitiendanube.com.evil.example/a.webp',
    'javascript:alert(1)',
    'not a url',
  ]) {
    const [mapped] = mapSearchPayload(payload([product({ media: [{ type: 'image', url }] })]), 23).products;
    assert.equal(mapped.image, null, url);
  }
});

test('a malformed payload throws', () => {
  for (const bad of [
    null,
    {},
    { products: [] },
    { products: 'x', pagination: { total_count: 0 } },
    payload([], -1),
    payload([null]),
    payload([product({ title: undefined })]),
    payload([product({ variants: undefined })]),
  ]) {
    assert.throws(() => mapSearchPayload(bad, 23), { name: 'SupplierPayloadError' });
  }
});

test('reads plain JSON, server-sent events and the text fallback', () => {
  const json = answer({ structuredContent: payload() });
  assert.equal(parseSearchResponse(json, 1, 23).products.length, 1);
  assert.equal(parseSearchResponse(`event: message\r\ndata: ${json}\r\n\r\n`, 1, 23).products.length, 1);
  const text = answer({ content: [{ type: 'text', text: JSON.stringify(payload()) }] });
  assert.equal(parseSearchResponse(text, 1, 23).products.length, 1);
  assert.throws(() => parseSearchResponse('<html>', 1, 23), { message: 'invalid_json' });
});

test('a tool error is a page past the end only after page 1', () => {
  const notFound = answer({ content: [{ type: 'text', text: 'HTTP 404' }], isError: true });
  assert.deepEqual(parseSearchResponse(notFound, 9, 23), { products: [], total: 0, pageCount: 0 });
  assert.throws(() => parseSearchResponse(notFound, 1, 23), { message: 'tool_error' });
  const other = answer({ content: [{ type: 'text', text: 'HTTP 500' }], isError: true });
  assert.throws(() => parseSearchResponse(other, 9, 23), { message: 'tool_error' });
});

test('the request carries query and cursor only when needed', () => {
  assert.deepEqual(buildSearchRequest('', 1).params.arguments.catalog, { pagination: { limit: 24 } });
  assert.deepEqual(buildSearchRequest('creatina', 2).params.arguments.catalog, {
    query: 'creatina',
    pagination: { limit: 24, cursor: '2' },
  });
});

test('fetching posts the request and fails on HTTP errors', async () => {
  let sent: RequestInit | undefined;
  const ok: typeof fetch = async (_input, init) => {
    sent = init;
    return new Response(answer({ structuredContent: payload() }));
  };
  assert.equal((await fetchSupplements('creatina', 2, 23, ok)).products.length, 1);
  assert.equal(sent?.method, 'POST');
  assert.deepEqual(JSON.parse(String(sent?.body)), buildSearchRequest('creatina', 2));

  const limited: typeof fetch = async () => new Response('slow down', { status: 429 });
  await assert.rejects(fetchSupplements('', 1, 23, limited), { message: 'supplier_http_429' });
});

test('URL params are parsed defensively', () => {
  for (const [raw, expected] of [[undefined, 1], ['0', 1], ['-2', 1], ['2.5', 1], ['abc', 1], ['3', 3], ['999', 200]] as const) {
    assert.equal(parsePage(raw), expected, String(raw));
  }
  assert.equal(parsePage(['4', '5']), 4);
  assert.equal(parseQuery(['  whey \n  protein ', 'x']), 'whey protein');
  assert.equal(parseQuery(undefined), '');
  assert.equal(parseQuery('a'.repeat(90)).length, 60);
  assert.equal(supplementsHref('', 1), '/suplementos');
  assert.equal(supplementsHref('whey & co', 2), '/suplementos?q=whey+%26+co&pagina=2');
});

const listing = (...pairs: [number, string][]) =>
  pairs
    .map(([price, transfer]) => {
      const fields = { price_number: price, price_number_raw: 1, price_with_payment_discount_short: transfer };
      return `<div data-variants="[${JSON.stringify(fields).replaceAll('"', '&quot;')}]"></div>`;
    })
    .join('');

test('the transfer discount is read from the store page only when every variant agrees', async () => {
  const html = listing([24025, '$18.499,25'], [1948, '$1.499,96'], [500, '$1,00']);
  assert.equal(parseTransferDiscount(html), 23);
  assert.equal(parseTransferDiscount(listing([10000, '$8.500,00'])), 15);
  for (const bad of ['', '<html>', listing([10000, '$7.700,00'], [10000, '$9.000,00']), listing([10000, '$100,00'])]) {
    assert.throws(() => parseTransferDiscount(bad), { message: 'invalid_transfer_discount' });
  }
  assert.equal(await fetchTransferDiscount(async () => new Response(html)), 23);
  await assert.rejects(fetchTransferDiscount(async () => new Response('', { status: 503 })), {
    message: 'supplier_http_503',
  });
});
