import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { timeoutFetch } from '../lib/timeout';

const TIMEOUT_MS = 8_000;
export const CATALOG_TAG = 'catalog';

function client(key: string | undefined, fetchImpl: typeof fetch): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: timeoutFetch(TIMEOUT_MS, fetchImpl) },
  });
}

/** Secret key client. Server only; read at request time so the build does not need the secret. */
export function createServiceClient(): SupabaseClient | null {
  return client(process.env.SUPABASE_SECRET_KEY, (input, init) => fetch(input, { ...init, cache: 'no-store' }));
}

/** Publishable key client for the public catalog, cached for a short while or not at all. */
export function createPublicClient(revalidateSeconds: number | null): SupabaseClient | null {
  return client(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, (input, init) =>
    fetch(
      input,
      revalidateSeconds === null
        ? { ...init, cache: 'no-store' }
        : { ...init, next: { revalidate: revalidateSeconds, tags: [CATALOG_TAG] } }
    )
  );
}
