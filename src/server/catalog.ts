import 'server-only';
import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { FALLBACK_CATALOG, type Catalog } from '../config/catalogo';
import { CATALOG_QUERIES, mergeCatalog, type CatalogRows } from '../lib/catalog';
import { createPublicClient } from './supabase';

export const CATALOG_REVALIDATE_SECONDS = 30;

/** Throws when the catalog cannot be read completely. */
export async function readCatalog(client: SupabaseClient | null): Promise<Catalog> {
  if (!client) throw new Error('supabase_not_configured');
  const entries = await Promise.all(
    Object.entries(CATALOG_QUERIES).map(async ([table, columns]) => {
      const { data, error } = await client.from(table).select(columns).retry(false);
      if (error) throw new Error('catalog_unavailable');
      return [table, data] as const;
    })
  );
  return mergeCatalog(Object.fromEntries(entries) as unknown as CatalogRows);
}

/** Catalog for rendering: falls back to the local one so the page survives an outage. */
export const getCatalog = cache(async (): Promise<Catalog> => {
  try {
    return await readCatalog(createPublicClient(CATALOG_REVALIDATE_SECONDS));
  } catch {
    console.error('[catalog] using the local fallback');
    return FALLBACK_CATALOG;
  }
});
