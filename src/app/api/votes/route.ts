import { createServiceClient } from '@/server/supabase';
import { handleVote, newVoterLimiter } from '@/server/votes';

export const runtime = 'nodejs';

export function POST(request: Request): Promise<Response> {
  return handleVote(request, {
    env: process.env,
    service: createServiceClient,
    allowNewVoter: newVoterLimiter,
  });
}
