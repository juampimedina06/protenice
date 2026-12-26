import 'server-only';
import { fail, json, readJson } from './http';
import { clientAddress, createLimiter, keyedHash, newVoter, readVoter } from './security';
import type { RpcClient } from './orders';

export interface VoteDeps {
  env: Record<string, string | undefined>;
  service: () => RpcClient | null;
  /** Caps how many new voter identities one connection can get. */
  allowNewVoter: (bucket: string) => boolean;
  log?: (message: string, detail: Record<string, unknown>) => void;
}

const RETRY = 'No pudimos guardar tu voto. Probá de nuevo.';

/** Ten new identities per connection per hour: enough for a household, slow for stuffing. */
export const newVoterLimiter = createLimiter(10, 60 * 60 * 1000);

export async function handleVote(request: Request, deps: VoteDeps): Promise<Response> {
  const log = deps.log ?? ((message, detail) => console.error(message, detail));
  const read = await readJson(request);
  if ('response' in read) return read.response;
  const body = read.body as Record<string, unknown> | null;
  const candidate = body?.candidateId;
  if (typeof candidate !== 'string' || !/^[a-z]{1,30}$/.test(candidate) || Object.keys(body!).length !== 1) {
    return fail(400, 'invalid_request', RETRY);
  }

  const secret = deps.env.SUPABASE_SECRET_KEY;
  const service = deps.service();
  if (!secret || !service) {
    log('[votes] server is not configured', {});
    return fail(503, 'unavailable', RETRY);
  }

  const headers: Record<string, string> = {};
  let voter = readVoter(request.headers.get('cookie'), secret);
  if (!voter) {
    const bucket = keyedHash(secret, 'ip', clientAddress(request.headers, deps.env));
    if (!deps.allowNewVoter(bucket)) {
      return fail(429, 'rate_limited', 'Hubo muchos votos desde tu conexión. Probá más tarde.');
    }
    const created = newVoter(secret, deps.env.NODE_ENV === 'production');
    voter = created.id;
    // Sent even if saving fails, so a retry reuses the identity.
    headers['set-cookie'] = created.cookie;
  }

  const failed = (status: number, code: string, message: string) => {
    const response = fail(status, code, message);
    for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
    return response;
  };

  try {
    const { error } = await service.rpc('cast_vote', {
      p_voter_hash: keyedHash(secret, 'voter', voter),
      p_candidate_id: candidate,
    });
    if (error?.message === 'invalid_candidate') return failed(422, 'invalid_candidate', 'Ese sabor ya no está en la votación.');
    if (error) {
      log('[votes] rpc failed', { code: error.code ?? 'none' });
      return failed(503, 'unavailable', RETRY);
    }
    return json(200, { ok: true }, headers);
  } catch (error) {
    log('[votes] database unreachable', { name: error instanceof Error ? error.name : 'unknown' });
    return failed(503, 'unavailable', RETRY);
  }
}
