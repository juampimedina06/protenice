/**
 * Pure rules for the supplements catalog. Everything the supplier sends is untrusted, and only the
 * fields built here (with the final price) ever leave the server. Client components may import the
 * types only.
 */
import {
  BRANDS,
  CATEGORIES,
  HIDDEN_TERMS,
  MARKUP_PERCENT,
  SORT_OPTIONS,
  SUPPLEMENTS_PAGE_SIZE,
} from '../config/suplementos';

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

/** Server-side shape: what filtering needs on top of what a card shows. */
export interface CatalogSupplement extends Supplement {
  categories: string[];
}

export interface SupplementFilters {
  query: string;
  /** Slugs from the config, or '' for none. */
  category: string;
  brand: string;
  order: '' | (typeof SORT_OPTIONS)[number]['value'];
  inStock: boolean;
}

export interface SupplementsPage {
  products: CatalogSupplement[];
  total: number;
  pageCount: number;
}

/** One supplier answer. */
export interface SupplierPage extends SupplementsPage {
  /** Every product the supplier sent, shown or not, and how many it says there are. */
  listedIds: string[];
  listedTotal: number;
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

function first(value: Param): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

/** Reads the URL, keeping only values from the allow lists. */
export function parseFilters(params: Record<string, Param>): SupplementFilters {
  const category = first(params.categoria);
  const brand = first(params.marca);
  return {
    query: parseQuery(params.q),
    category: CATEGORIES.some((item) => item.slug === category) ? category : '',
    brand: BRANDS.some((item) => item.slug === brand) ? brand : '',
    order: SORT_OPTIONS.find((item) => item.value === first(params.orden))?.value ?? '',
    inStock: first(params.stock) === '1',
  };
}

export function activeFilterCount({ category, brand, order, inStock }: SupplementFilters): number {
  return [category, brand, order, inStock].filter(Boolean).length;
}

export function supplementsHref(filters: Partial<SupplementFilters>, page = 1): string {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.category) params.set('categoria', filters.category);
  if (filters.brand) params.set('marca', filters.brand);
  if (filters.order) params.set('orden', filters.order);
  if (filters.inStock) params.set('stock', '1');
  if (page > 1) params.set('pagina', String(page));
  const search = params.toString();
  return search ? `/suplementos?${search}` : '/suplementos';
}

/** Without search or filters one supplier page is enough; anything else needs the whole catalog. */
export function isPlainListing(filters: SupplementFilters): boolean {
  return !filters.query && activeFilterCount(filters) === 0;
}

/** What a card shows by default: the first available variant, else the first. */
function defaultVariant({ variants }: Supplement): SupplementVariant {
  return variants.find((item) => item.available) ?? variants[0];
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Every word must be in the title or a category. Title matches come first, else the given order. */
export function searchProducts(products: CatalogSupplement[], query: string): CatalogSupplement[] {
  // A trailing plural "s" is dropped: the singular is a substring of the plural.
  const words = normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (word.length > 2 ? word.replace(/s$/, '') : word));
  if (words.length === 0) return [...products];
  const inTitle: CatalogSupplement[] = [];
  const elsewhere: CatalogSupplement[] = [];
  for (const product of products) {
    const title = normalize(product.title);
    if (words.every((word) => title.includes(word))) {
      inTitle.push(product);
      continue;
    }
    const all = `${title} ${normalize(product.categories.join(' '))}`;
    if (words.every((word) => all.includes(word))) elsewhere.push(product);
  }
  return [...inTitle, ...elsewhere];
}

export function applyFilters(products: CatalogSupplement[], filters: SupplementFilters): CatalogSupplement[] {
  const merchant = CATEGORIES.find((item) => item.slug === filters.category)?.merchant;
  const brand = BRANDS.find((item) => item.slug === filters.brand)?.label;
  // Labels are plain words from the config, so they need no escaping.
  const wholeWords = brand && new RegExp(`(?<![\\p{L}\\p{N}])${brand}(?![\\p{L}\\p{N}])`, 'iu');
  const matches = searchProducts(products, filters.query).filter(
    (product) =>
      (!merchant || product.categories.includes(merchant)) &&
      (!wholeWords || wholeWords.test(product.title)) &&
      (!filters.inStock || defaultVariant(product).available)
  );
  if (!filters.order) return matches;
  const direction = filters.order === 'menor' ? 1 : -1;
  return matches.sort((a, b) => {
    const left = defaultVariant(a);
    const right = defaultVariant(b);
    return Number(right.available) - Number(left.available) || (left.price - right.price) * direction;
  });
}

export function paginate(products: CatalogSupplement[], page: number): SupplementsPage {
  return {
    products: products.slice((page - 1) * SUPPLEMENTS_PAGE_SIZE, page * SUPPLEMENTS_PAGE_SIZE),
    total: products.length,
    pageCount: Math.ceil(products.length / SUPPLEMENTS_PAGE_SIZE),
  };
}

export function buildSearchRequest(page: number, limit: number = SUPPLEMENTS_PAGE_SIZE) {
  return {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name: 'search_catalog',
      arguments: {
        // The supplier's cursor is the page number.
        catalog: { pagination: { limit, ...(page > 1 ? { cursor: String(page) } : {}) } },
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

/** The supplier's own categories; missing or odd entries are ignored. */
function merchantCategories(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const { value: name, taxonomy } = (item ?? {}) as Json;
    return taxonomy === 'merchant' && typeof name === 'string' ? [name] : [];
  });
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

export function mapSearchPayload(
  payload: unknown,
  discountPercent: number,
  pageSize: number = SUPPLEMENTS_PAGE_SIZE
): SupplierPage {
  const root = record(payload);
  const total = record(root.pagination).total_count;
  if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) {
    throw new SupplierPayloadError('invalid_total');
  }

  const products: CatalogSupplement[] = [];
  const listedIds: string[] = [];
  let hidden = 0;
  for (const value of list(root.products)) {
    const raw = record(value);
    const { title } = raw;
    if (typeof title !== 'string' || !title.trim()) throw new SupplierPayloadError('expected_title');
    const id = identifier(raw.id);
    listedIds.push(id);
    const lower = title.toLowerCase();
    if (HIDDEN_TERMS.some((term) => lower.includes(term))) {
      hidden += 1;
      continue;
    }
    const variants = list(raw.variants)
      .map((item) => variant(item, discountPercent))
      .filter((item): item is SupplementVariant => item !== null);
    if (variants.length === 0) continue;
    products.push({
      id,
      title: title.trim(),
      image: image(raw.media),
      variants,
      categories: merchantCategories(raw.categories),
    });
  }

  const pageCount = Math.ceil(total / pageSize);
  // The supplier's total includes hidden products; it can only be corrected when they are all here.
  return {
    products,
    total: pageCount > 1 ? total : Math.max(total - hidden, 0),
    pageCount,
    listedIds,
    listedTotal: total,
  };
}

/** Reads a JSON-RPC answer, sent as plain JSON or as server-sent events. */
export function parseSearchResponse(
  body: string,
  page: number,
  discountPercent: number,
  pageSize: number = SUPPLEMENTS_PAGE_SIZE
): SupplierPage {
  const events = body.split(/\r?\n/).filter((line) => line.startsWith('data: '));
  const messages = events.length ? events.map((line) => line.slice(6)) : [body];
  const result = record(record(parseJson(messages[messages.length - 1])).result);
  const first = Array.isArray(result.content) ? (result.content[0] as Json | undefined) : undefined;
  const text = typeof first?.text === 'string' ? first.text : '';

  if (result.isError) {
    // A page beyond the end is reported as a tool error.
    if (page > 1 && text.includes('HTTP 404')) return { products: [], total: 0, pageCount: 0, listedIds: [], listedTotal: 0 };
    throw new SupplierPayloadError('tool_error');
  }
  return mapSearchPayload(result.structuredContent ?? parseJson(text), discountPercent, pageSize);
}
