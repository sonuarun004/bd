import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { apiPagePath, passThrough } from '../edge/cloudflare/worker.js';

const ORIGIN = 'https://main--bd--sonuarun004.aem.live';

test('only /api/page/<path>.json is handled as page JSON', () => {
  assert.equal(apiPagePath('/api/page/en-us/about-bd.json'), '/en-us/about-bd');
  assert.equal(apiPagePath('/api/page/index.json'), '/');
  assert.equal(apiPagePath('/en-us/about-bd'), null);
  assert.equal(apiPagePath('/query-index.json'), null);
  assert.equal(apiPagePath('/redirects.json'), null);
  assert.equal(apiPagePath('/x/en-us/a.json', '/x'), '/en-us/a');
});

test('site requests pass through to Edge Delivery on the same domain', async () => {
  let seen;
  const fakeFetch = async (url, init) => {
    seen = { url, host: init.headers.get('x-forwarded-host') };
    return new Response('ok', { status: 301, headers: { location: `${ORIGIN}/en-us/about-bd`, 'x-robots-tag': 'noindex' } });
  };
  const resp = await passThrough(new Request('https://www.example.com/?a=1'), ORIGIN, fakeFetch);
  assert.equal(seen.url, `${ORIGIN}/?a=1`);
  assert.equal(seen.host, 'www.example.com');
  assert.equal(resp.headers.get('location'), '/en-us/about-bd');
  assert.equal(resp.headers.get('x-robots-tag'), null);
});

test('non-GET page JSON requests are rejected', async () => {
  const post = await worker.fetch(new Request('https://www.example.com/api/page/en-us/about-bd.json', { method: 'POST' }), { ORIGIN });
  assert.equal(post.status, 405);
  const opts = await worker.fetch(new Request('https://www.example.com/api/page/en-us/about-bd.json', { method: 'OPTIONS' }), { ORIGIN });
  assert.equal(opts.status, 204);
});
