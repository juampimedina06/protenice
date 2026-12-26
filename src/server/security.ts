import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

type Env = Record<string, string | undefined>;

/** Keyed hash with a separate key per purpose, derived from the server secret. */
export function keyedHash(secret: string, purpose: 'ip' | 'voter' | 'voter-cookie', value: string): string {
  const key = createHmac('sha256', secret).update(`protenice:${purpose}:v1`).digest();
  return createHmac('sha256', key).update(value).digest('hex');
}

/** One subscriber usually owns a whole IPv6 /64, so rate limit the prefix. */
function ipv6Prefix(address: string): string {
  const [head, tail] = address.toLowerCase().split('%')[0].split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const gap = Array.from({ length: Math.max(0, 8 - left.length - right.length) }, () => '0');
  const groups = tail === undefined ? left : [...left, ...gap, ...right];
  return `${groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(':')}::/64`;
}

/**
 * The address to rate limit by. Only Vercel's `x-vercel-forwarded-for` (or `x-real-ip`) is
 * trusted, and only when running on Vercel, which overwrites them so clients cannot forge them.
 * Anywhere else (local development included) everybody shares the `local` bucket.
 */
export function clientAddress(headers: Headers, env: Env): string {
  if (env.VERCEL !== '1') return 'local';
  const raw = (headers.get('x-vercel-forwarded-for') ?? headers.get('x-real-ip') ?? '').split(',')[0].trim();
  const mapped = raw.replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, '');
  const version = isIP(mapped);
  if (version === 4) return mapped;
  return version === 6 ? ipv6Prefix(mapped) : 'unknown';
}

export const VOTER_COOKIE = 'pn_voter';

function signature(secret: string, id: string): string {
  return keyedHash(secret, 'voter-cookie', id).slice(0, 32);
}

/** The voter id from a cookie this server signed, or null. */
export function readVoter(cookieHeader: string | null, secret: string): string | null {
  const value = new RegExp(`(?:^|;\\s*)${VOTER_COOKIE}=([0-9a-f]{32})\\.([0-9a-f]{32})(?:;|$)`).exec(cookieHeader ?? '');
  if (!value) return null;
  const [, id, signed] = value;
  return timingSafeEqual(Buffer.from(signed), Buffer.from(signature(secret, id))) ? id : null;
}

export function newVoter(secret: string, secure: boolean): { id: string; cookie: string } {
  const id = randomBytes(16).toString('hex');
  const cookie = `${VOTER_COOKIE}=${id}.${signature(secret, id)}; Path=/api/votes; Max-Age=31536000; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
  return { id, cookie };
}

/** Best effort, in memory: each server instance keeps its own count. */
export function createLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return (bucket: string): boolean => {
    const since = now() - windowMs;
    if (hits.size > 5000) hits.clear();
    const recent = (hits.get(bucket) ?? []).filter((time) => time > since);
    if (recent.length >= max) {
      hits.set(bucket, recent);
      return false;
    }
    hits.set(bucket, [...recent, now()]);
    return true;
  };
}
