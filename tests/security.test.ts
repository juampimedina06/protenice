import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clientAddress, createLimiter, keyedHash, newVoter, readVoter } from '../src/server/security';

const vercel = { VERCEL: '1' };
const headers = (value: string) => new Headers({ 'x-vercel-forwarded-for': value, 'x-forwarded-for': '6.6.6.6' });

describe('client identity', () => {
  it('trusts the proxy header only on Vercel', () => {
    assert.equal(clientAddress(headers('203.0.113.7'), vercel), '203.0.113.7');
    assert.equal(clientAddress(headers('203.0.113.7'), {}), 'local');
    assert.equal(clientAddress(new Headers({ 'x-forwarded-for': '6.6.6.6' }), vercel), 'unknown');
    assert.equal(clientAddress(headers('not-an-ip'), vercel), 'unknown');
  });

  it('groups IPv6 by /64 and unwraps mapped IPv4', () => {
    const one = clientAddress(headers('2001:db8:1:2:aaaa::1'), vercel);
    assert.equal(one, clientAddress(headers('2001:0db8:0001:0002:bbbb:1:2:3'), vercel));
    assert.notEqual(one, clientAddress(headers('2001:db8:1:3::1'), vercel));
    assert.equal(clientAddress(headers('::ffff:203.0.113.7'), vercel), '203.0.113.7');
  });

  it('hashes with a key per purpose and never keeps the raw address', () => {
    const hash = keyedHash('secret', 'ip', '203.0.113.7');
    assert.match(hash, /^[0-9a-f]{64}$/);
    assert.notEqual(hash, keyedHash('secret', 'voter', '203.0.113.7'));
    assert.notEqual(hash, keyedHash('other', 'ip', '203.0.113.7'));
  });

  it('accepts only voter cookies it signed', () => {
    const { id, cookie } = newVoter('secret', true);
    assert.match(cookie, /HttpOnly; SameSite=Lax; Secure$/);
    const value = cookie.split(';')[0];
    assert.equal(readVoter(`a=1; ${value}`, 'secret'), id);
    assert.equal(readVoter(value, 'other'), null);
    assert.equal(readVoter(`pn_voter=${'a'.repeat(32)}.${'b'.repeat(32)}`, 'secret'), null);
    assert.equal(readVoter(null, 'secret'), null);
  });

  it('limits new identities per connection inside a window', () => {
    let time = 0;
    const allow = createLimiter(2, 100, () => time);
    assert.deepEqual([allow('a'), allow('a'), allow('a'), allow('b')], [true, true, false, true]);
    time = 101;
    assert.equal(allow('a'), true);
  });
});
