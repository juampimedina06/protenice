import 'server-only';
import { unstable_cache } from 'next/cache';
import {
  FALLBACK_TRANSFER_DISCOUNT_PERCENT,
  HIDDEN_TERMS,
  MARKUP_PERCENT,
  SUPPLEMENTS_CACHE_SECONDS,
  SUPPLEMENTS_PAGE_SIZE,
} from '../config/suplementos';
import {
  buildSearchRequest,
  parseSearchResponse,
  parseTransferDiscount,
  type SupplementsPage,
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
  query: string,
  page: number,
  discountPercent: number,
  send: typeof fetch = fetch
): Promise<SupplementsPage> {
  const response = await timeoutFetch(SUPPLIER_TIMEOUT_MS, send)(SUPPLIER_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify(buildSearchRequest(query, page)),
  });
  if (!response.ok) throw new Error(`supplier_http_${response.status}`);
  return parseSearchResponse(await response.text(), page, discountPercent);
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

// The trimmed result is cached (raw pages approach Next's 2 MB item limit). The pricing rules are
// part of the key so that changing them does not serve old entries. Errors are thrown, so not cached.
const readCached = unstable_cache(
  (query: string, page: number, discountPercent: number) => fetchSupplements(query, page, discountPercent),
  ['suplementos', String(MARKUP_PERCENT), String(SUPPLEMENTS_PAGE_SIZE), ...HIDDEN_TERMS],
  { revalidate: SUPPLEMENTS_CACHE_SECONDS }
);

/** Null when the supplier cannot be read. */
export async function getSupplements(query: string, page: number): Promise<SupplementsPage | null> {
  try {
    return await readCached(query, page, await transferDiscount());
  } catch (error) {
    console.error('[suplementos] supplier unavailable:', error instanceof Error ? error.message : 'unknown');
    return null;
  }
}
