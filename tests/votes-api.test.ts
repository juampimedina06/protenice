import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createLimiter } from '../src/server/security';
import { handleVote, type VoteDeps } from '../src/server/votes';
import { fakeSupabase, post } from './fixtures';

const OK = { data: null, error: null };

function setup(supabase: ReturnType<typeof fakeSupabase>, max = 10) {
  const deps: VoteDeps = {
    env: { SUPABASE_SECRET_KEY: 'test-secret', NODE_ENV: 'production' },
    service: () => supabase.client,
    allowNewVoter: createLimiter(max, 1000),
    log: () => {},
  };
  return (body: unknown, cookie?: string) => handleVote(post('/api/votes', body, cookie ? { cookie } : {}), deps);
}

describe('POST /api/votes', () => {
  it('issues an httpOnly cookie once and keeps the same hashed voter', async () => {
    const supabase = fakeSupabase(OK, OK);
    const vote = setup(supabase);
    const first = await vote({ candidateId: 'menta' });
    assert.equal(first.status, 200);
    const cookie = first.headers.get('set-cookie')!;
    assert.match(cookie, /HttpOnly; SameSite=Lax; Secure/);
    const second = await vote({ candidateId: 'ddl' }, cookie.split(';')[0]);
    assert.equal(second.headers.get('set-cookie'), null);
    const [a, b] = supabase.calls;
    assert.equal(a.args.p_voter_hash, b.args.p_voter_hash);
    assert.ok(!cookie.includes(String(a.args.p_voter_hash)));
  });

  it('slows repeated new identities without blocking returning voters', async () => {
    const supabase = fakeSupabase(OK, OK);
    const vote = setup(supabase, 1);
    const cookie = (await vote({ candidateId: 'menta' })).headers.get('set-cookie')!.split(';')[0];
    assert.equal((await vote({ candidateId: 'menta' })).status, 429);
    assert.equal((await vote({ candidateId: 'ddl' }, cookie)).status, 200);
    assert.equal(supabase.calls.length, 2);
  });

  it('validates input and maps failures', async () => {
    const invalid = setup(fakeSupabase({ data: null, error: { message: 'invalid_candidate' } }));
    assert.equal((await invalid({ candidateId: 'nada' })).status, 422);
    assert.equal((await setup(fakeSupabase())({ candidateId: 'menta' })).status, 503);
    assert.equal((await setup(fakeSupabase())({ candidateId: 'menta', extra: 1 })).status, 400);
    assert.equal((await setup(fakeSupabase())({})).status, 400);
  });
});
