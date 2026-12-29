/**
 * Pure rules for the supplements catalog. Everything the supplier sends is untrusted, and only the
 * fields built here (with the final price) ever leave the server. Client components may import the
 * types only.
 */
import { HIDDEN_TERMS, MARKUP_PERCENT, SUPPLEMENTS_PAGE_SIZE } from '../config/suplementos';

export interface SupplementVariant {
  id: string;
  title: string;
  /** Final price in whole pesos. */
  price: number;
  available: boolean;
}

export interface Supplement {
  id: string;
  title: string;
  image: string | null;
  variants: SupplementVariant[];
}

export interface SupplementsPage {
  products: Supplement[];
  total: number;
  pageCount: number;
}

export const MAX_PAGE = 200;
export const MAX_QUERY_LENGTH = 60;
const IMAGE_HOST = 'acdn-us.mitiendanube.com';

type Json = Record<string, unknown>;
type Param = string | string[] | undefined;

export class SupplierPayloadError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'SupplierPayloadError';
  }
}

function record(value: unknown): Json {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new SupplierPayloadError('expected_object');
  }
  return value as Json;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new SupplierPayloadError('expected_array');
  return value;
}

function identifier(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'string' && value) return value;
  throw new SupplierPayloadError('expected_id');
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // The native message quotes the body, which must not reach the logs.
    throw new SupplierPayloadError('invalid_json');
  }
}

/** Listed cents to final whole pesos: the supplier's transfer discount first, then the markup. */
export function finalPrice(cents: number, discountPercent: number, markupPercent: number = MARKUP_PERCENT): number {
  return Math.round((cents * (100 - discountPercent) * (100 + markupPercent)) / 1_000_000);
}

/**
 * Reads the transfer discount from a store listing page, where each variant shows both prices.
 * Throws unless every variant agrees, because one percentage is applied to the whole catalog.
 */
export function parseTransferDiscount(html: string): number {
  const pairs = html
    .replaceAll('&quot;', '"')
    .matchAll(/"price_number":(\d+(?:\.\d+)?),[^{}]*?"price_with_payment_discount_short":"\$([\d.]+(?:,\d+)?)"/g);
  const found = new Set<number>();
  for (const [, listed, discounted] of pairs) {
    const price = Number(listed);
    // Cents rounding is only negligible on larger prices.
    if (price < 1000) continue;
    const transfer = Number(discounted.replaceAll('.', '').replace(',', '.'));
    found.add(Math.round((1 - transfer / price) * 1000) / 10);
  }
  const [percent] = found;
  if (found.size !== 1 || percent < 0 || percent > 50) throw new SupplierPayloadError('invalid_transfer_discount');
  return percent;
}

export function parsePage(value: Param): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d+$/.test(raw)) return 1;
  return Math.min(Math.max(Number(raw), 1), MAX_PAGE);
}

export function parseQuery(value: Param): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LENGTH).trim();
}

export function supplementsHref(query: string, page: number): string {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (page > 1) params.set('pagina', String(page));
  const search = params.toString();
  return search ? `/suplementos?${search}` : '/suplementos';
}

export function buildSearchRequest(query: string, page: number) {
  return {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name: 'search_catalog',
      arguments: {
        catalog: {
          ...(query ? { query } : {}),
          // The supplier's cursor is the page number.
          pagination: { limit: SUPPLEMENTS_PAGE_SIZE, ...(page > 1 ? { cursor: String(page) } : {}) },
        },
      },
    },
  };
}

function image(media: unknown): string | null {
  if (!Array.isArray(media)) return null;
  for (const item of media) {
    const { type, url } = (item ?? {}) as Json;
    if (type !== 'image' || typeof url !== 'string' || !URL.canParse(url)) continue;
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && parsed.host === IMAGE_HOST && !parsed.username) return parsed.href;
  }
  return null;
}

/** Null when the variant has no price in ARS. */
function variant(value: unknown, discountPercent: number): SupplementVariant | null {
  const raw = record(value);
  const { amount, currency } = (raw.price ?? {}) as Json;
  if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount <= 0 || currency !== 'ARS') {
    return null;
  }
  return {
    id: identifier(raw.id),
    title: typeof raw.title === 'string' ? raw.title.trim() : '',
    price: finalPrice(amount, discountPercent),
    available: (raw.availability as Json | undefined)?.available === true,
  };
}

export function mapSearchPayload(payload: unknown, discountPercent: number): SupplementsPage {
  const root = record(payload);
  const total = record(root.pagination).total_count;
  if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) {
    throw new SupplierPayloadError('invalid_total');
  }

  const products: Supplement[] = [];
  let hidden = 0;
  for (const value of list(root.products)) {
    const raw = record(value);
    const { title } = raw;
    if (typeof title !== 'string' || !title.trim()) throw new SupplierPayloadError('expected_title');
    const lower = title.toLowerCase();
    if (HIDDEN_TERMS.some((term) => lower.includes(term))) {
      hidden += 1;
      continue;
    }
    const variants = list(raw.variants)
      .map((item) => variant(item, discountPercent))
      .filter((item): item is SupplementVariant => item !== null);
    if (variants.length === 0) continue;
    products.push({ id: identifier(raw.id), title: title.trim(), image: image(raw.media), variants });
  }

  const pageCount = Math.ceil(total / SUPPLEMENTS_PAGE_SIZE);
  // The supplier's total includes hidden products; it can only be corrected when they are all here.
  return { products, total: pageCount > 1 ? total : Math.max(total - hidden, 0), pageCount };
}

/** Reads a JSON-RPC answer, sent as plain JSON or as server-sent events. */
export function parseSearchResponse(body: string, page: number, discountPercent: number): SupplementsPage {
  const events = body.split(/\r?\n/).filter((line) => line.startsWith('data: '));
  const messages = events.length ? events.map((line) => line.slice(6)) : [body];
  const result = record(record(parseJson(messages[messages.length - 1])).result);
  const first = Array.isArray(result.content) ? (result.content[0] as Json | undefined) : undefined;
  const text = typeof first?.text === 'string' ? first.text : '';

  if (result.isError) {
    // A page beyond the end is reported as a tool error.
    if (page > 1 && text.includes('HTTP 404')) return { products: [], total: 0, pageCount: 0 };
    throw new SupplierPayloadError('tool_error');
  }
  return mapSearchPayload(result.structuredContent ?? parseJson(text), discountPercent);
}
