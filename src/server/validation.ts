import 'server-only';
import { MAX_CART_ITEMS, MAX_LINE_QUANTITY } from '../config/catalogo';
import type { OrderRequest } from '../lib/api';

const FIELDS = ['idempotencyKey', 'name', 'phone', 'mode', 'address', 'note', 'items', 'expectedTotal', 'website'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CART_KEY = /^(h\|[a-z]{1,20}\|[a-z]{1,4}|c\|[a-z]{1,20}\|(0|[1-9][0-9]?))$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Strict: unknown fields and wrong types are rejected. Returns the code of the first problem. */
export function parseOrder(body: unknown): { order: OrderRequest } | { code: string } {
  if (!isRecord(body) || Object.keys(body).some((key) => !FIELDS.includes(key))) return { code: 'invalid_request' };
  const { idempotencyKey, name, phone, mode, address = '', note = '', items, expectedTotal, website = '' } = body;
  if (website !== '') return { code: 'invalid_request' };
  if (typeof idempotencyKey !== 'string' || !UUID.test(idempotencyKey)) return { code: 'invalid_request' };
  if (typeof expectedTotal !== 'number' || !Number.isSafeInteger(expectedTotal) || expectedTotal < 0) {
    return { code: 'invalid_request' };
  }
  if (mode !== 'r' && mode !== 'd') return { code: 'invalid_delivery_mode' };
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) return { code: 'invalid_name' };
  const digits = typeof phone === 'string' ? phone.replace(/\D/g, '').length : 0;
  if (typeof phone !== 'string' || phone.trim().length > 30 || digits < 8 || digits > 17) return { code: 'invalid_phone' };
  if (typeof address !== 'string') return { code: 'invalid_address' };
  if (mode === 'd' && (address.trim().length < 5 || address.trim().length > 200)) return { code: 'invalid_address' };
  if (typeof note !== 'string') return { code: 'invalid_request' };
  if (note.trim().length > 500) return { code: 'note_too_long' };

  if (!isRecord(items)) return { code: 'invalid_items' };
  const entries = Object.entries(items);
  if (entries.length === 0) return { code: 'empty_order' };
  let units = 0;
  for (const [key, quantity] of entries) {
    if (!CART_KEY.test(key)) return { code: 'invalid_item' };
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_LINE_QUANTITY) {
      return { code: 'invalid_quantity' };
    }
    units += quantity;
  }
  if (units > MAX_CART_ITEMS) return { code: 'order_too_large' };

  return {
    order: {
      idempotencyKey,
      name: name.trim(),
      phone: phone.trim(),
      mode,
      address: mode === 'd' ? address.trim() : '',
      note: note.trim(),
      items: items as Record<string, number>,
      expectedTotal,
      website: '',
    },
  };
}
