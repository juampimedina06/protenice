import 'server-only';

export const MAX_BODY_BYTES = 8 * 1024;

export function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });
}

export function fail(status: number, code: string, message: string, extra: object = {}): Response {
  return json(status, { error: { code, message }, ...extra });
}

const BAD_REQUEST = 'No pudimos leer tu pedido. Recargá la página y probá de nuevo.';

/** Browsers send Origin on POST: it has to be this site. */
function isSameOrigin(headers: Headers): boolean {
  const site = headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  try {
    return new URL(headers.get('origin') ?? '').host === headers.get('host');
  } catch {
    return false;
  }
}

async function readLimited(request: Request): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks).toString('utf8');
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}

/** Same origin, JSON, small. Returns the parsed body or the response to send back. */
export async function readJson(request: Request): Promise<{ body: unknown } | { response: Response }> {
  if (!isSameOrigin(request.headers)) return { response: fail(403, 'forbidden', BAD_REQUEST) };
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') return { response: fail(415, 'unsupported_media_type', BAD_REQUEST) };
  const text = await readLimited(request);
  if (text === null) return { response: fail(413, 'too_large', BAD_REQUEST) };
  try {
    return { body: JSON.parse(text) };
  } catch {
    return { response: fail(400, 'invalid_request', BAD_REQUEST) };
  }
}
