/*
 * Adobe App Builder (I/O Runtime) web action around the JSON export.
 *
 *   GET https://<namespace>.adobeioruntime.net/api/v1/web/bd-json-export/page/en-us/about-bd.json
 *   GET https://<namespace>.adobeioruntime.net/api/v1/web/bd-json-export/page?path=/en-us/about-bd
 *
 * Inputs (app.config.yaml): ORIGIN - Edge Delivery host to read published pages from.
 */
import { exportPage, DEFAULT_ORIGIN } from '../../src/handler.js';

// I/O Runtime web actions already send `access-control-allow-origin: *`; repeating it
// here would produce "*,*", which browsers reject.
const HEADERS = {
  'access-control-allow-methods': 'GET, OPTIONS',
};

const json = (statusCode, body, extra = {}) => ({
  statusCode,
  headers: { 'content-type': 'application/json; charset=utf-8', ...HEADERS, ...extra },
  body,
});

/** Page path from the URL suffix (/en-us/about-bd.json) or the ?path= parameter. */
export function pagePath(params) {
  let path = params.path || params.__ow_path || '/';
  if (!path.startsWith('/')) path = `/${path}`;
  path = path.replace(/\.json$/, '').replace(/\/$/, '');
  if (path === '' || path === '/index') return '/';
  return path;
}

/** Public URL of this web action for a suffix, e.g. .../web/bd-json-export/page/en-us/x.json */
export function actionUrl(params, suffix) {
  const headers = params.__ow_headers || {};
  const host = headers['x-forwarded-host'] || headers.host;
  // __OW_ACTION_NAME is "/<namespace>/<package>/<action>"
  const [, , pkg, action] = (process.env.__OW_ACTION_NAME || '').split('/');
  if (!host || !pkg || !action) return suffix;
  return `https://${host.split(',')[0].trim()}/api/v1/web/${pkg}/${action}${suffix}`;
}

export async function main(params = {}) {
  const method = (params.__ow_method || 'get').toLowerCase();
  if (method === 'options') return { statusCode: 204, headers: HEADERS };
  if (method !== 'get') return json(405, { error: 'method not allowed' });

  const origin = params.ORIGIN || DEFAULT_ORIGIN;
  const path = pagePath(params);
  try {
    const result = await exportPage(path, { origin });
    if (result.location && result.status >= 300 && result.status < 400) {
      // follow the site's redirects sheet (e.g. / -> /en-us/about-bd)
      const target = new URL(result.location, origin);
      if (target.origin === new URL(origin).origin) {
        const next = `${target.pathname.replace(/\/$/, '') || '/index'}.json`;
        const location = actionUrl(params, next);
        return { statusCode: result.status, headers: { ...HEADERS, location } };
      }
    }
    if (result.status !== 200) {
      return json(result.status === 404 ? 404 : 502, {
        error: 'page not found or not published', path, status: result.status,
      });
    }
    return json(200, result.json, {
      'cache-control': 'public, max-age=300, stale-while-revalidate=600',
      ...(result.json.lastModified ? { 'last-modified': result.json.lastModified } : {}),
    });
  } catch (e) {
    return json(502, { error: e.message, path });
  }
}
