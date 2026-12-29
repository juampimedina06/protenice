import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  activeFilterCount,
  applyFilters,
  buildSearchRequest,
  finalPrice,
  paginate,
  searchProducts,
  parseFilters,
  mapSearchPayload,
  parsePage,
  parseQuery,
  parseSearchResponse,
  parseTransferDiscount,
  supplementsHref,
  type CatalogSupplement,
  type SupplementFilters,
} from '../src/lib/suplementos';
import { fetchSupplements, fetchTransferDiscount, readSnapshot } from '../src/server/suplementos';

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
  assert.equal(finalPrice(2402500, 23), 23124);
  assert.equal(finalPrice(120, 0), 2); // $1.50 rounds up
  assert.equal(finalPrice(119, 0), 1);
  assert.equal(finalPrice(100000, 0, 0), 1000);
});

test('mapping keeps only public fields and never the supplier cost or link', () => {
  const page = mapSearchPayload(payload(), 23);
  assert.deepEqual(page, {
    products: [
      {
        id: '1',
        title: 'Creatina',
        image: IMAGE,
        variants: [{ id: '10', title: '300 g', price: 23124, available: true }],
        categories: [],
      },
    ],
    total: 1,
    pageCount: 1,
    listedIds: ['1'],
    listedTotal: 1,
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
  assert.deepEqual(page.products[0].variants, [{ id: '11', title: '300 g', price: 23124, available: false }]);
});

test('hidden terms are matched in the title regardless of case', () => {
  const titles = ['OSTARINE 10mg', 'Mk-677 x90', 'Pack SARMs', 'Rad140', 'Llavero SUPLEFITCBA', 'Creatina'];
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
  assert.equal(parseSearchResponse(notFound, 9, 23).pageCount, 0);
  assert.throws(() => parseSearchResponse(notFound, 1, 23), { message: 'tool_error' });
  const other = answer({ content: [{ type: 'text', text: 'HTTP 500' }], isError: true });
  assert.throws(() => parseSearchResponse(other, 9, 23), { message: 'tool_error' });
});

test('the request carries the cursor only after page 1', () => {
  assert.deepEqual(buildSearchRequest(1).params.arguments.catalog, { pagination: { limit: 24 } });
  assert.deepEqual(buildSearchRequest(2, 50).params.arguments.catalog, { pagination: { limit: 50, cursor: '2' } });
});

test('fetching posts the request and fails on HTTP errors', async () => {
  let sent: RequestInit | undefined;
  const ok: typeof fetch = async (_input, init) => {
    sent = init;
    return new Response(answer({ structuredContent: payload() }));
  };
  assert.equal((await fetchSupplements(2, 23, ok)).products.length, 1);
  assert.equal(sent?.method, 'POST');
  assert.deepEqual(JSON.parse(String(sent?.body)), buildSearchRequest(2));

  const limited: typeof fetch = async () => new Response('slow down', { status: 429 });
  await assert.rejects(fetchSupplements(1, 23, limited), { message: 'supplier_http_429' });
});

test('URL params are parsed defensively', () => {
  for (const [raw, expected] of [[undefined, 1], ['0', 1], ['-2', 1], ['2.5', 1], ['abc', 1], ['3', 3], ['999', 200]] as const) {
    assert.equal(parsePage(raw), expected, String(raw));
  }
  assert.equal(parsePage(['4', '5']), 4);
  assert.equal(parseQuery(['  whey \n  protein ', 'x']), 'whey protein');
  assert.equal(parseQuery(undefined), '');
  assert.equal(parseQuery('a'.repeat(90)).length, 60);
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

const none: SupplementFilters = { query: '', category: '', brand: '', order: '', inStock: false };

const item = (id: string, price: number, extra: Partial<CatalogSupplement> = {}): CatalogSupplement => ({
  id,
  title: `Producto ${id}`,
  image: null,
  variants: [{ id, title: '', price, available: true }],
  categories: [],
  ...extra,
});

const ids = (products: { id: string }[]) => products.map((product) => product.id);

test('only merchant categories are kept, and they may be missing', () => {
  const categories = [
    { value: 'Creatinas', taxonomy: 'merchant' },
    { value: 'Health', taxonomy: 'google' },
    null,
  ];
  const [mapped, bare] = mapSearchPayload(payload([product({ categories }), product({ id: 2 })]), 23).products;
  assert.deepEqual(mapped.categories, ['Creatinas']);
  assert.deepEqual(bare.categories, []);
});

test('filter params are validated against the allow lists', () => {
  assert.deepEqual(
    parseFilters({ q: ' whey ', categoria: 'proteinas', marca: ['body-advance', 'ena'], orden: 'menor', stock: '1' }),
    { query: 'whey', category: 'proteinas', brand: 'body-advance', order: 'menor', inStock: true }
  );
  assert.deepEqual(parseFilters({ categoria: 'x', marca: '<script>', orden: 'asc', stock: 'true' }), none);
  assert.equal(activeFilterCount(none), 0);
  assert.equal(activeFilterCount({ ...none, query: 'a', brand: 'ena', inStock: true }), 2);
});

test('links preserve every param and omit the empty ones', () => {
  assert.equal(supplementsHref(none), '/suplementos');
  assert.equal(supplementsHref({ ...none, query: 'whey & co' }, 2), '/suplementos?q=whey+%26+co&pagina=2');
  assert.equal(
    supplementsHref({ query: 'x', category: 'barras', brand: 'ena', order: 'mayor', inStock: true }, 3),
    '/suplementos?q=x&categoria=barras&marca=ena&orden=mayor&stock=1&pagina=3'
  );
});

test('search ignores accents, case and plurals, and needs every word', () => {
  const products = [
    item('a', 1, { title: 'Colágeno hidrolizado' }),
    item('b', 1, { title: 'Creatina monohidrato ENA' }),
    item('c', 1, { title: 'Pote ENA', categories: ['Creatinas'] }),
  ];
  assert.deepEqual(ids(searchProducts(products, 'COLAGENOS')), ['a']);
  assert.deepEqual(ids(searchProducts(products, 'creatinas ena')), ['b', 'c']);
  assert.deepEqual(ids(searchProducts(products, 'creatina whey')), []);
  assert.deepEqual(ids(searchProducts(products, '')), ['a', 'b', 'c']);
});

test('title matches rank before category matches, and a price order overrides that', () => {
  const products = [
    item('category', 1, { title: 'Pote', categories: ['Creatinas'] }),
    item('title', 9, { title: 'Creatina' }),
    item('title2', 5, { title: 'Creatina micronizada' }),
  ];
  const creatine = { ...none, query: 'creatina' };
  assert.deepEqual(ids(applyFilters(products, creatine)), ['title', 'title2', 'category']);
  assert.deepEqual(ids(applyFilters(products, { ...creatine, order: 'menor' })), ['category', 'title2', 'title']);
});

test('filters by merchant category, whole-word brand and stock', () => {
  const sold = [{ id: 's', title: '', price: 1, available: false }];
  const products = [
    item('a', 1, { title: 'Whey ENA 1kg', categories: ['Proteinas'] }),
    item('b', 1, { title: 'Avena proteica', categories: ['Proteinas'] }),
    item('c', 1, { title: 'Creatina (Ena)', categories: ['Creatinas'], variants: sold }),
  ];
  assert.deepEqual(ids(applyFilters(products, { ...none, category: 'proteinas' })), ['a', 'b']);
  assert.deepEqual(ids(applyFilters(products, { ...none, brand: 'ena' })), ['a', 'c']);
  assert.deepEqual(ids(applyFilters(products, { ...none, brand: 'ena', inStock: true })), ['a']);
});

test('sorts by the default card price with out of stock last', () => {
  const variants = (...list: [number, boolean][]) =>
    list.map(([price, available], i) => ({ id: String(i), title: '', price, available }));
  const products = [
    item('sold', 0, { variants: variants([1, false]) }),
    item('second', 0, { variants: variants([5, false], [300, true]) }),
    item('cheap', 100),
    item('dear', 900),
  ];
  assert.deepEqual(ids(applyFilters(products, { ...none, order: 'menor' })), ['cheap', 'second', 'dear', 'sold']);
  assert.deepEqual(ids(applyFilters(products, { ...none, order: 'mayor' })), ['dear', 'second', 'cheap', 'sold']);
  assert.deepEqual(ids(applyFilters(products, none)), ['sold', 'second', 'cheap', 'dear']);
});

test('local pagination slices by 24 with exact totals', () => {
  const products = Array.from({ length: 50 }, (_, i) => item(String(i), i + 1));
  const last = paginate(products, 3);
  assert.deepEqual(ids(last.products), ['48', '49']);
  assert.equal(last.total, 50);
  assert.equal(last.pageCount, 3);
  assert.deepEqual(paginate(products, 4).products, []);
});

/** A supplier with `total` products, one in three out of stock, served 50 per page. */
function supplier(total: number, fail: (page: number, attempt: number) => Response | undefined = () => undefined) {
  const attempts = new Map<number, number>();
  let running = 0;
  let peak = 0;
  const send: typeof fetch = async (_input, init) => {
    const { pagination } = JSON.parse(String(init?.body)).params.arguments.catalog;
    const page = Number(pagination.cursor ?? 1);
    const attempt = (attempts.get(page) ?? 0) + 1;
    attempts.set(page, attempt);
    peak = Math.max(peak, ++running);
    await new Promise((resolve) => setImmediate(resolve));
    running -= 1;
    const start = (page - 1) * pagination.limit;
    const products = Array.from({ length: Math.max(0, Math.min(pagination.limit, total - start)) }, (_, i) => {
      const id = start + i + 1;
      return product({ id, variants: [variant(id * 10000, { availability: { available: id % 3 !== 0 } })] });
    });
    return fail(page, attempt) ?? new Response(answer({ structuredContent: payload(products, total) }));
  };
  return { send, attempts, peak: () => peak };
}

const fast = (send: typeof fetch) => ({ send, retryDelayMs: 0 });
const rpcError = () => new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { code: -32000 } }));

test('the snapshot reads every page in order, never more than four at a time', async () => {
  const fake = supplier(520);
  const snapshot = await readSnapshot(23, fast(fake.send));
  assert.equal(snapshot.length, 520);
  assert.deepEqual(ids(snapshot.slice(48, 52)), ['49', '50', '51', '52']);
  assert.equal(fake.attempts.size, 11);
  assert.equal(fake.peak(), 4);
});

test('sort and stock work over the whole catalog', async () => {
  const snapshot = await readSnapshot(23, fast(supplier(120).send));
  const listing = paginate(applyFilters(snapshot, { ...none, order: 'mayor', inStock: true }), 1);
  assert.equal(listing.total, 80);
  assert.equal(listing.pageCount, 4);
  assert.deepEqual(ids(listing.products.slice(0, 3)), ['119', '118', '116']);
});

test('products repeated between pages appear once', async () => {
  const repeated = new Response(answer({ structuredContent: payload([product({ id: 1 }), product({ id: 52 })], 100) }));
  const fake = supplier(100, (page) => (page === 2 ? repeated.clone() : undefined));
  await assert.rejects(readSnapshot(23, fast(fake.send)), { message: 'incomplete_catalog' });

  const overlap = supplier(52, (page) =>
    page === 2
      ? new Response(answer({ structuredContent: payload([1, 51, 52].map((id) => product({ id })), 52) }))
      : undefined
  );
  const snapshot = await readSnapshot(23, fast(overlap.send));
  assert.equal(snapshot.length, 52);
  assert.equal(new Set(ids(snapshot)).size, 52);
});

test('a failed or malformed page is retried', async () => {
  const fake = supplier(200, (page, attempt) => {
    if (page === 2 && attempt === 1) return rpcError();
    if (page === 3 && attempt <= 2) return new Response('', { status: 429 });
    return undefined;
  });
  assert.equal((await readSnapshot(23, fast(fake.send))).length, 200);
  assert.equal(fake.attempts.get(2), 2);
  assert.equal(fake.attempts.get(3), 3);
});

test('a page that keeps failing fails the whole load', async () => {
  const fake = supplier(200, (page) => (page === 3 ? rpcError() : undefined));
  await assert.rejects(readSnapshot(23, fast(fake.send)), { name: 'SupplierPayloadError' });
  assert.equal(fake.attempts.get(3), 3);
});

test('an empty or short catalog is rejected', async () => {
  await assert.rejects(readSnapshot(23, fast(supplier(0).send)), { message: 'missing_page' });
  const empty = new Response(answer({ structuredContent: payload([], 200) }));
  const short = supplier(200, (page) => (page === 4 ? empty.clone() : undefined));
  await assert.rejects(readSnapshot(23, fast(short.send)), { message: 'incomplete_catalog' });
});
