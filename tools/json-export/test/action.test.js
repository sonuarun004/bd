import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pagePath, actionUrl, main } from '../actions/page/index.js';

test('page path comes from the URL suffix or ?path=', () => {
  assert.equal(pagePath({ __ow_path: '/en-us/about-bd.json' }), '/en-us/about-bd');
  assert.equal(pagePath({ path: 'en-us/about-bd' }), '/en-us/about-bd');
  assert.equal(pagePath({ __ow_path: '/index.json' }), '/');
  assert.equal(pagePath({}), '/');
});

test('redirect targets are absolute web action URLs', () => {
  process.env.__OW_ACTION_NAME = '/12345-bd/bd-json-export/page';
  const params = { __ow_headers: { host: '12345-bd.adobeioruntime.net' } };
  assert.equal(
    actionUrl(params, '/en-us/about-bd.json'),
    'https://12345-bd.adobeioruntime.net/api/v1/web/bd-json-export/page/en-us/about-bd.json',
  );
  assert.equal(actionUrl({}, '/x.json'), '/x.json');
});

test('only GET and OPTIONS are served', async () => {
  assert.equal((await main({ __ow_method: 'post' })).statusCode, 405);
  assert.equal((await main({ __ow_method: 'options' })).statusCode, 204);
});
