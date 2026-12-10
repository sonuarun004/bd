/*
 * Cloudflare Worker: Edge Delivery site + page JSON on the same domain.
 *
 *   GET /api/page/en-us/about-bd.json  -> JSON export of the published page (cached at the edge)
 *   GET /api/page/index.json           -> follows the site's redirects sheet (/ -> /en-us/about-bd)
 *   anything else                      -> passed through to the Edge Delivery origin (the website)
 *
 * The converter is the same one used by the App Builder action (../../src). Edge Delivery's own
 * JSON resources (/query-index.json, /redirects.json, spreadsheets) keep working because only
 * the /api/page/ prefix is handled here.
 *
 * Environment (wrangler.toml [vars]):
 *   ORIGIN      Edge Delivery host the site and the JSON are read from (live site by default)
 *   API_PREFIX  path prefix for page JSON (default /api/page)
 *   JSON_TTL    edge cache seconds for page JSON (default 300)
 */
import { exportPage, DEFAULT_ORIGIN } from '../../src/handler.js';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, HEAD, OPTIONS',
};

const json = (status, body, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', ...CORS, ...headers },
});

/** Page path for a /api/page/<path>.json request, or null when the request is for the site. */
export function apiPagePath(pathname, prefix = '/api/page') {
  if (!pathname.startsWith(`${prefix}/`) || !pathname.endsWith('.json')) return null;
  const path = pathname.slice(prefix.length).replace(/\.json$/, '').replace(/\/$/, '');
  return path === '' || path === '/index' ? '/' : path;
}

/** Pass a website request through to Edge Delivery, as a bring-your-own-CDN front. */
export async function passThrough(request, origin, fetchImpl = fetch) {
  const url = new URL(request.url);
  const upstream = new URL(url.pathname + url.search, origin);
  const headers = new Headers(request.headers);
  headers.set('x-forwarded-host', url.host);
  headers.delete('host');
  const resp = await fetchImpl(upstream.toString(), {
    method: request.method,
    headers,
    redirect: 'manual',
  });
  const out = new Response(resp.body, resp);
  // aem.live marks *.aem.live as noindex; the production domain must be indexable
  out.headers.delete('x-robots-tag');
  // keep redirects on this domain
  const loc = out.headers.get('location');
  if (loc && loc.startsWith(origin)) out.headers.set('location', loc.slice(origin.length) || '/');
  return out;
}

/** Serve a page as JSON, with redirects mapped back onto the /api/page/ prefix. */
export async function serveJson(request, path, env, fetchImpl = fetch) {
  const origin = env.ORIGIN || DEFAULT_ORIGIN;
  const prefix = env.API_PREFIX || '/api/page';
  const ttl = Number(env.JSON_TTL || 300);
  const result = await exportPage(path, { origin, fetchImpl });
  if (result.location && result.status >= 300 && result.status < 400) {
    const target = new URL(result.location, origin);
    if (target.origin === new URL(origin).origin) {
      const next = `${prefix}${target.pathname.replace(/\/$/, '') || '/index'}.json`;
      return new Response(null, { status: result.status, headers: { location: next, ...CORS } });
    }
  }
  if (result.status !== 200) {
    return json(result.status === 404 ? 404 : 502, { error: 'page not found or not published', path, status: result.status });
  }
  return json(200, result.json, {
    'cache-control': `public, max-age=${ttl}, stale-while-revalidate=${ttl * 2}`,
    ...(result.json.lastModified ? { 'last-modified': result.json.lastModified } : {}),
  });
}

export default {
  async fetch(request, env = {}, ctx = undefined) {
    const url = new URL(request.url);
    const origin = env.ORIGIN || DEFAULT_ORIGIN;
    const path = apiPagePath(url.pathname, env.API_PREFIX || '/api/page');
    if (path === null) return passThrough(request, origin);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'GET' && request.method !== 'HEAD') return json(405, { error: 'method not allowed' });

    // edge cache (Cloudflare Cache API) so each page is converted at most once per TTL per location
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    const key = new Request(url.toString(), { method: 'GET' });
    if (cache) {
      const hit = await cache.match(key);
      if (hit) return hit;
    }
    let resp;
    try {
      resp = await serveJson(request, path, env);
    } catch (e) {
      return json(502, { error: e.message, path });
    }
    if (cache && resp.status === 200 && ctx) ctx.waitUntil(cache.put(key, resp.clone()));
    return resp;
  },
};
