import 'server-only';
import { calcularResumenPedido, describirClave, type Catalog, type OrderCalculationResult } from '../config/catalogo';
import type { OrderRequest, SavedOrder } from '../lib/api';
import { fail, json, readJson } from './http';
import { clientAddress, keyedHash } from './security';
import { parseOrder } from './validation';

export interface RpcClient {
  rpc(
    fn: string,
    args: Record<string, unknown>
  ): PromiseLike<{ data: unknown; error: { message?: string; code?: string; details?: string | null } | null }>;
}

export interface OrderDeps {
  env: Record<string, string | undefined>;
  service: () => RpcClient | null;
  /** Fresh read with the publishable key; throws when unavailable. */
  catalog: () => Promise<Catalog>;
  /** The cached catalog no longer matches the database. */
  onStaleCatalog?: () => void;
  log?: (message: string, detail: Record<string, unknown>) => void;
}

const RETRY = 'No pudimos guardar tu pedido. Probá de nuevo en un momento.';
const BAD_ITEM = 'Hay un producto de tu pedido que no es válido. Revisá el carrito.';

/** Database codes (the exact error message) to HTTP status and copy. Anything else is a 503. */
const ERRORS: Record<string, [number, string]> = {
  invalid_request: [400, 'No pudimos leer tu pedido. Recargá la página y probá de nuevo.'],
  store_closed: [409, 'Por ahora no estamos tomando pedidos.'],
  rate_limited: [429, 'Recibimos varios pedidos seguidos desde tu conexión. Esperá unos minutos y probá de nuevo.'],
  item_unavailable: [409, 'ya no está disponible. Sacalo del pedido para continuar.'],
  insufficient_stock: [409, 'Probá con menos cantidad u otro sabor.'],
  invalid_name: [422, 'El nombre tiene que tener entre 2 y 80 caracteres.'],
  invalid_phone: [422, 'Revisá tu WhatsApp: poné el número con la característica.'],
  invalid_delivery_mode: [422, 'Elegí retiro o delivery.'],
  invalid_address: [422, 'Poné una dirección de 5 a 200 caracteres.'],
  note_too_long: [422, 'La nota puede tener hasta 500 caracteres.'],
  invalid_items: [422, BAD_ITEM],
  invalid_item: [422, BAD_ITEM],
  invalid_quantity: [422, BAD_ITEM],
  invalid_combo_split: [422, BAD_ITEM],
  empty_order: [422, 'Tu pedido está vacío.'],
  order_too_large: [422, 'El pedido supera las 200 unidades.'],
};

const STALE = ['store_closed', 'item_unavailable', 'insufficient_stock', 'invalid_item'];

/** Name of the cart key or `flavor|size` the database attaches to item errors. */
function productName(catalog: Catalog, detail: string): string | null {
  const [first, second] = detail.split('|');
  try {
    const line = describirClave(catalog, first === 'h' || first === 'c' ? detail : `h|${first}|${second}`, 'r');
    return `${line.nombre} (${line.det})`;
  } catch {
    return null;
  }
}

function errorResponse(code: string, catalog: Catalog | null, detail?: string | null): Response {
  const known = ERRORS[code];
  if (!known) return fail(503, 'unavailable', RETRY);
  let [status, message] = known;
  if (code === 'store_closed' && catalog) message = catalog.store.closedMessage;
  const name = catalog && detail ? productName(catalog, detail) : null;
  if (code === 'item_unavailable') message = `${name ?? 'Un producto'} ${message}`;
  if (code === 'insufficient_stock') message = `No nos queda stock suficiente${name ? ` de ${name}` : ''}. ${message}`;
  return fail(status, code, message);
}

interface Summary {
  number: number;
  subtotal: number;
  total: number;
  shipping_cost: number | null;
  replayed: boolean;
}

function isSummary(data: unknown): data is Summary {
  const row = data as Partial<Summary> | null;
  return typeof row?.number === 'number' && typeof row.total === 'number' && typeof row.subtotal === 'number';
}

/** The database summary has no lines, so they are rebuilt from the same stored catalog. */
function savedOrder(summary: Summary, quote: OrderCalculationResult | null): { order: SavedOrder } {
  const priced = quote?.total === summary.subtotal;
  return {
    order: {
      number: summary.number,
      total: summary.total,
      shippingCost: summary.shipping_cost,
      replayed: summary.replayed === true,
      lines: (quote?.lineas ?? []).map(({ n, nombre, det, precio }) => ({ n, nombre, det, precio: priced ? precio : null })),
    },
  };
}

function quoteOrder(catalog: Catalog, order: OrderRequest): OrderCalculationResult | null {
  try {
    return calcularResumenPedido(catalog, order.items, order.mode, true);
  } catch {
    return null;
  }
}

export async function handleOrder(request: Request, deps: OrderDeps): Promise<Response> {
  const log = deps.log ?? ((message, detail) => console.error(message, detail));
  const read = await readJson(request);
  if ('response' in read) return read.response;
  const parsed = parseOrder(read.body);
  if ('code' in parsed) return errorResponse(parsed.code, null);
  const { order } = parsed;

  const secret = deps.env.SUPABASE_SECRET_KEY;
  const service = deps.service();
  if (!secret || !service) {
    log('[orders] server is not configured', {});
    return fail(503, 'unavailable', RETRY);
  }

  try {
    const catalog = await deps.catalog();
    const quote = quoteOrder(catalog, order);
    const args = {
      p_idempotency_key: order.idempotencyKey,
      p_ip_hash: keyedHash(secret, 'ip', clientAddress(request.headers, deps.env)),
      p_name: order.name,
      p_phone: order.phone,
      p_delivery_mode: order.mode,
      p_items: order.items,
      p_address: order.mode === 'd' ? order.address : null,
      p_note: order.note || null,
    };

    const changed = quote?.total !== order.expectedTotal;
    // An empty cart can never create an order, but a repeated key still returns the saved one.
    // That tells a retry of a saved order apart from a new order whose price changed.
    const { data, error } = await service.rpc('create_web_order', changed ? { ...args, p_items: {} } : args);

    if (changed && error?.message === 'empty_order') {
      deps.onStaleCatalog?.();
      if (!quote) return errorResponse('invalid_item', catalog);
      return fail(409, 'price_changed', 'Los precios cambiaron.', { total: quote.total });
    }
    if (error) {
      const code = error.message ?? '';
      if (STALE.includes(code)) deps.onStaleCatalog?.();
      // Never log messages or details: they can quote what the customer typed.
      if (!ERRORS[code]) log('[orders] rpc failed', { code: error.code ?? 'none' });
      return errorResponse(code, catalog, error.details);
    }
    if (!isSummary(data)) {
      log('[orders] unexpected rpc response', {});
      return fail(503, 'unavailable', RETRY);
    }
    return json(200, savedOrder(data, quote));
  } catch (error) {
    log('[orders] database unreachable', { name: error instanceof Error ? error.name : 'unknown' });
    return fail(503, 'unavailable', RETRY);
  }
}
