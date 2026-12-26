import { revalidateTag } from 'next/cache';
import { readCatalog } from '@/server/catalog';
import { handleOrder } from '@/server/orders';
import { CATALOG_TAG, createPublicClient, createServiceClient } from '@/server/supabase';

export const runtime = 'nodejs';

export function POST(request: Request): Promise<Response> {
  return handleOrder(request, {
    env: process.env,
    service: createServiceClient,
    catalog: () => readCatalog(createPublicClient(null)),
    onStaleCatalog: () => revalidateTag(CATALOG_TAG),
  });
}
