import 'server-only';
import { unstable_cache } from 'next/cache';
import {
  FALLBACK_TRANSFER_DISCOUNT_PERCENT,
  HIDDEN_TERMS,
  MARKUP_PERCENT,
  SNAPSHOT_CONCURRENCY,
  SNAPSHOT_PAGE_SIZE,
  SNAPSHOT_RETRIES,
  SNAPSHOT_RETRY_DELAY_MS,
  SUPPLEMENTS_CACHE_SECONDS,
  SUPPLEMENTS_PAGE_SIZE,
} from '../config/suplementos';
import {
  applyFilters,
  buildSearchRequest,
  isPlainListing,
  paginate,
  parseSearchResponse,
  parseTransferDiscount,
  SupplierPayloadError,
  type CatalogSupplement,
  type SupplementFilters,
  type SupplementsPage,
  type SupplierPage,
} from '../lib/suplementos';
import { timeoutFetch } from '../lib/timeout';

const SUPPLIER_ENDPOINT = 'https://ucp.tiendanube.com/stores/3684940/mcp';
const SUPPLIER_LISTING = 'https://www.suplefitcba.com.ar/productos/';
const SUPPLIER_TIMEOUT_MS = 10_000;

/** The catalog endpoint only has listed prices, so the discount comes from the store's own page. */
export async function fetchTransferDiscount(send: typeof fetch = fetch): Promise<number> {
  const response = await timeoutFetch(SUPPLIER_TIMEOUT_MS, send)(SUPPLIER_LISTING, { cache: 'no-store' });
  if (!response.ok) throw new Error(`supplier_http_${response.status}`);
  return parseTransferDiscount(await response.text());
}

/** One uncached read. Throws on any failure. */
export async function fetchSupplements(
  page: number,
  discountPercent: number,
  send: typeof fetch = fetch,
  pageSize: number = SUPPLEMENTS_PAGE_SIZE
): Promise<SupplierPage> {
  const response = await timeoutFetch(SUPPLIER_TIMEOUT_MS, send)(SUPPLIER_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify(buildSearchRequest(page, pageSize)),
    // Caching happens on the parsed result; a cached error answer would defeat the retries.
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`supplier_http_${response.status}`);
  return parseSearchResponse(await response.text(), page, discountPercent, pageSize);
}

interface SnapshotOptions {
  send?: typeof fetch;
  retryDelayMs?: number;
}

async function readSnapshotPage(
  page: number,
  discountPercent: number,
  { send = fetch, retryDelayMs = SNAPSHOT_RETRY_DELAY_MS }: SnapshotOptions
): Promise<SupplierPage> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const result = await fetchSupplements(page, discountPercent, send, SNAPSHOT_PAGE_SIZE);
      // A page inside the catalog that reads as past the end would leave a hole.
      if (result.pageCount === 0) throw new SupplierPayloadError('missing_page');
      return result;
    } catch (error) {
      if (attempt >= SNAPSHOT_RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
    }
  }
}

/** The whole catalog in the supplier's order. Throws rather than returning a partial one. */
export async function readSnapshot(
  discountPercent: number,
  options: SnapshotOptions = {}
): Promise<CatalogSupplement[]> {
  const head = await readSnapshotPage(1, discountPercent, options);
  const pages = [head];
  let next = 2;
  let failed = false;
  const worker = async () => {
    while (!failed && next <= head.pageCount) {
      const page = next++;
      try {
        pages[page - 1] = await readSnapshotPage(page, discountPercent, options);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: SNAPSHOT_CONCURRENCY }, worker));

  // The catalog can change while it is being read, so a small difference is accepted.
  const listed = new Set(pages.flatMap((page) => page.listedIds)).size;
  if (Math.abs(listed - head.listedTotal) > Math.max(3, head.listedTotal * 0.01)) {
    throw new SupplierPayloadError('incomplete_catalog');
  }
  const unique = new Map<string, CatalogSupplement>();
  for (const page of pages) for (const product of page.products) unique.set(product.id, product);
  return [...unique.values()];
}

const readCachedDiscount = unstable_cache(() => fetchTransferDiscount(), ['suplementos-transferencia'], {
  revalidate: SUPPLEMENTS_CACHE_SECONDS,
});

async function transferDiscount(): Promise<number> {
  try {
    return await readCachedDiscount();
  } catch (error) {
    console.error(
      '[suplementos] using the fallback transfer discount:',
      error instanceof Error ? error.message : 'unknown'
    );
    return FALLBACK_TRANSFER_DISCOUNT_PERCENT;
  }
}

// Only trimmed results are cached (raw pages approach Next's 2 MB item limit). The pricing rules are
// part of the key so that changing them does not serve old entries. Errors are thrown, so not cached.
const CACHE_KEY = [String(MARKUP_PERCENT), ...HIDDEN_TERMS];

const readCachedPage = unstable_cache(
  (page: number, discountPercent: number) => fetchSupplements(page, discountPercent),
  ['suplementos-pagina-v3', String(SUPPLEMENTS_PAGE_SIZE), ...CACHE_KEY],
  { revalidate: SUPPLEMENTS_CACHE_SECONDS }
);

/** Callers that arrive while a load is running get that same load. */
const loading = new Map<number, Promise<CatalogSupplement[]>>();

function loadSnapshot(discountPercent: number): Promise<CatalogSupplement[]> {
  let pending = loading.get(discountPercent);
  if (!pending) {
    pending = readSnapshot(discountPercent).finally(() => loading.delete(discountPercent));
    loading.set(discountPercent, pending);
  }
  return pending;
}

const readCachedSnapshot = unstable_cache(loadSnapshot, ['suplementos-catalogo', ...CACHE_KEY], {
  revalidate: SUPPLEMENTS_CACHE_SECONDS,
});

/** Null when the supplier cannot be read. */
export async function getSupplements(filters: SupplementFilters, page: number): Promise<SupplementsPage | null> {
  try {
    const discount = await transferDiscount();
    if (isPlainListing(filters)) return await readCachedPage(page, discount);
    return paginate(applyFilters(await readCachedSnapshot(discount), filters), page);
  } catch (error) {
    console.error('[suplementos] supplier unavailable:', error instanceof Error ? error.message : 'unknown');
    return null;
  }
}

/** Fills the catalog cache ahead of the first search or filter. */
export async function warmSnapshot(): Promise<void> {
  try {
    await readCachedSnapshot(await transferDiscount());
  } catch (error) {
    console.error('[suplementos] warm-up failed:', error instanceof Error ? error.message : 'unknown');
  }
}
