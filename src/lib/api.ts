/** Shapes shared by the API routes and the browser. */

export interface SavedLine {
  n: number;
  nombre: string;
  det: string;
  /** null when the stored order no longer matches today's catalog prices. */
  precio: string | null;
}

/** An order as the server saved it. */
export interface SavedOrder {
  number: number;
  total: number;
  /** null when shipping is agreed later (combos with delivery). */
  shippingCost: number | null;
  replayed: boolean;
  lines: SavedLine[];
}

export interface ApiError {
  error: { code: string; message: string };
  /** Only for `price_changed`. */
  total?: number;
}

export interface OrderRequest {
  idempotencyKey: string;
  name: string;
  phone: string;
  mode: 'r' | 'd';
  address: string;
  note: string;
  items: Record<string, number>;
  expectedTotal: number;
  /** Honeypot: people never see it, so it must arrive empty. */
  website: string;
}
