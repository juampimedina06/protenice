import type { CatalogRows } from '../src/lib/catalog';

/** The rows the seeded database returns. */
export function catalogRows(): CatalogRows {
  return {
    store_settings: [{ orders_open: true, closed_message: 'Cerrado hasta el lunes.' }],
    flavors: [
      { id: 'choco', name: 'Capuchino', short_name: 'CAPU', description: 'Café espresso.', available: true },
      { id: 'cookies', name: 'Cookies & Cream', short_name: 'COOKIES', description: 'Crema.', available: true },
      { id: 'dubai', name: 'Chocolate Dubai', short_name: 'DUBAI', description: 'Pistacho y kataifi.', available: true },
      { id: 'menta', name: 'Menta granizada', short_name: 'MENTA', description: 'Menta y cacao.', available: true },
      { id: 'frutilla', name: 'Frutilla', short_name: 'FRUTILLA', description: 'Próximamente.', available: false },
    ],
    sizes: [
      { id: 'q', label: '1/4 kg', protein_grams: 30, price_pickup: 9360, price_delivery: 12960 },
      { id: 'm', label: '1/2 kg', protein_grams: 60, price_pickup: 15120, price_delivery: 19440 },
    ],
    combos: [
      { id: 'deg', name: 'Pack Degustación', description: 'Dos.', price: 16800, size_id: 'q', pot_count: 2, allow_mix: false, available: true },
      { id: 'sem', name: 'Pack Semana Fit', description: 'Dos.', price: 27200, size_id: 'm', pot_count: 2, allow_mix: true, available: true },
      { id: 'club', name: 'Protenice Club', description: 'Ocho.', price: 67400, size_id: 'q', pot_count: 8, allow_mix: true, available: true },
    ],
    vote_candidates: [
      { id: 'menta', name: 'Menta granizada', active: true, sort_order: 2 },
      { id: 'pistacho', name: 'Pistacho', active: true, sort_order: 1 },
      { id: 'ddl', name: 'Dulce de leche', active: false, sort_order: 3 },
      { id: 'sin-imagen', name: 'Otro', active: true, sort_order: 4 },
    ],
  };
}

export const ORIGIN = 'http://tienda.test';

export function post(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, host: 'tienda.test', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

type Reply = { data: unknown; error: { message: string; code?: string; details?: string } | null };

/** Records RPC calls and answers from a queue. */
export function fakeSupabase(...replies: Reply[]) {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  return {
    calls,
    client: {
      rpc: async (fn: string, args: Record<string, unknown>) => {
        calls.push({ fn, args });
        const reply = replies.shift();
        if (!reply) throw new TypeError('fetch failed');
        return reply;
      },
    },
  };
}
