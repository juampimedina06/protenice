import type { ApiError, OrderRequest, SavedOrder } from './api';

/** Local storage key for the customer's form and the pending attempt. */
export const DRAFT_KEY = 'protenice_pedido_v1';
export const REQUEST_TIMEOUT_MS = 15_000;

export interface CustomerForm {
  nom: string;
  tel: string;
  calle: string;
  nota: string;
}

/** An idempotency key tied to the exact contents it was generated for. */
export interface Attempt {
  key: string;
  fingerprint: string;
}

export interface FormErrors {
  nom?: string;
  tel?: string;
  dir?: string;
}

/** `report` grows only when errors are reported, which is the only time focus may move. */
export interface ErrorState {
  errors: FormErrors;
  report: number;
}

export function reportErrors(state: ErrorState, errors: FormErrors): ErrorState {
  return { errors, report: state.report + 1 };
}

/** Editing a field clears its error without counting as a new report. */
export function clearError(state: ErrorState, field: keyof FormErrors): ErrorState {
  return state.errors[field] ? { ...state, errors: { ...state.errors, [field]: undefined } } : state;
}

export const EMPTY_FORM: CustomerForm = { nom: '', tel: '', calle: '', nota: '' };

export function fingerprint(cart: Record<string, number>, mode: 'r' | 'd', form: CustomerForm): string {
  return JSON.stringify([
    Object.entries(cart).sort(([a], [b]) => a.localeCompare(b)),
    mode,
    form.nom.trim(),
    form.tel.trim(),
    mode === 'd' ? form.calle.trim() : '',
    form.nota.trim(),
  ]);
}

/** UUID v4 that also works over plain http on a local network, where randomUUID is missing. */
export function newKey(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Same contents keep their key, so a retry finds the same order; any change gets a new one. */
export function attemptFor(previous: Attempt | null, current: string, generate = newKey): Attempt {
  return previous?.fingerprint === current ? previous : { key: generate(), fingerprint: current };
}

export function parseDraft(raw: string | null): { form: CustomerForm; attempt: Attempt | null } {
  try {
    const data = JSON.parse(raw ?? 'null') as { form?: Record<string, unknown>; attempt?: Record<string, unknown> } | null;
    const field = (name: keyof CustomerForm) => {
      const value = data?.form?.[name];
      return typeof value === 'string' ? value : '';
    };
    const { key, fingerprint: print } = data?.attempt ?? {};
    return {
      form: { nom: field('nom'), tel: field('tel'), calle: field('calle'), nota: field('nota') },
      attempt: typeof key === 'string' && typeof print === 'string' ? { key, fingerprint: print } : null,
    };
  } catch {
    return { form: EMPTY_FORM, attempt: null };
  }
}

export type SubmitResult =
  | { kind: 'ok'; order: SavedOrder }
  | { kind: 'price_changed'; total: number }
  | { kind: 'rejected'; code: string; message: string }
  /** The order may or may not have been saved. */
  | { kind: 'unknown' };

async function post(url: string, body: unknown, send: typeof fetch, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await send(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    return { response, data: (await response.json()) as unknown };
  } finally {
    clearTimeout(timer);
  }
}

export async function sendOrder(
  order: OrderRequest,
  send: typeof fetch = fetch,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<SubmitResult> {
  try {
    const { response, data } = await post('/api/orders', order, send, timeoutMs);
    const saved = (data as { order?: SavedOrder }).order;
    if (response.ok && saved && typeof saved.number === 'number') return { kind: 'ok', order: saved };
    const { error, total } = data as Partial<ApiError>;
    if (error?.code === 'price_changed' && typeof total === 'number') return { kind: 'price_changed', total };
    if (error && response.status >= 400 && response.status < 500) {
      return { kind: 'rejected', code: error.code, message: error.message };
    }
    return { kind: 'unknown' };
  } catch {
    return { kind: 'unknown' };
  }
}

/** Resolves to null when the server saved the vote, or to the message to show. */
export async function sendVote(
  candidateId: string,
  send: typeof fetch = fetch,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<string | null> {
  const fallback = 'No pudimos guardar tu voto. Probá de nuevo.';
  try {
    const { response, data } = await post('/api/votes', { candidateId }, send, timeoutMs);
    if (response.ok && (data as { ok?: boolean }).ok === true) return null;
    return (data as Partial<ApiError>).error?.message ?? fallback;
  } catch {
    return fallback;
  }
}
