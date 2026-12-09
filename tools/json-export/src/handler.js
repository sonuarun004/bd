/*
 * Fetch handler: GET /<page-path>.json -> JSON export of the published page.
 *
 * Standard Request/Response, so it runs as a Cloudflare/Fastly-style edge worker,
 * in Deno, or in Node 18+ (see cli.js / server.js). It reads the page and the
 * site's block models from the Edge Delivery origin, so the JSON always follows
 * what is published and what the code defines.
 *
 * env.ORIGIN  Edge Delivery host to read from (default: live site)
 */
import { parseHTML } from 'linkedom';
import { pageToJson } from './converter.js';

export const DEFAULT_ORIGIN = 'https://main--bd--sonuarun004.aem.live';
const MODEL_FILES = { models: 'component-models.json', definition: 'component-definition.json', filters: 'component-filters.json' };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, OPTIONS' };

let modelCache = { origin: null, at: 0, data: null };

export async function loadModels(origin, fetchImpl = fetch) {
  const fresh = Date.now() - modelCache.at < 5 * 60 * 1000;
  if (modelCache.origin === origin && fresh) return modelCache.data;
  const entries = await Promise.all(Object.entries(MODEL_FILES).map(async ([key, file]) => {
    const r = await fetchImpl(`${origin}/${file}`);
    if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
    return [key, await r.json()];
  }));
  const data = Object.fromEntries(entries);
  modelCache = { origin, at: Date.now(), data };
  return data;
}

/** Export one page path (e.g. "/en-us/about-bd") from an origin. */
export async function exportPage(path, { origin = DEFAULT_ORIGIN, fetchImpl = fetch } = {}) {
  const pageUrl = `${origin}${path}`;
  const [resp, models] = await Promise.all([fetchImpl(pageUrl, { redirect: 'manual' }), loadModels(origin, fetchImpl)]);
  if (resp.status >= 300 && resp.status < 400) {
    return { status: resp.status, location: resp.headers.get('location') };
  }
  if (!resp.ok) return { status: resp.status };
  const html = await resp.text();
  const { document } = parseHTML(html);
  const json = pageToJson(document, { url: pageUrl, path, ...models });
  json.lastModified = resp.headers.get('last-modified') || undefined;
  return { status: 200, json };
}

export default {
  async fetch(request, env = {}) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: CORS });
    const { pathname } = new URL(request.url);
    if (!pathname.endsWith('.json')) {
      return new Response(JSON.stringify({ error: 'Request /<page-path>.json' }), { status: 400, headers: { 'content-type': 'application/json', ...CORS } });
    }
    let path = pathname.replace(/\.json$/, '');
    if (path === '' || path === '/index') path = '/';
    try {
      const result = await exportPage(path, { origin: env.ORIGIN || DEFAULT_ORIGIN });
      if (result.location && result.status >= 300 && result.status < 400) {
        // follow the site's redirects sheet: / -> /en-us/about-bd gives
        // /index.json -> /en-us/about-bd.json
        const target = new URL(result.location, request.url);
        const own = [new URL(request.url).origin, new URL(env.ORIGIN || DEFAULT_ORIGIN).origin];
        if (own.includes(target.origin)) {
          return new Response(null, { status: result.status, headers: { location: `${target.pathname.replace(/\/$/, '') || '/index'}.json`, ...CORS } });
        }
      }
      if (result.status !== 200) {
        const body = { error: 'page not found or not published', status: result.status, location: result.location };
        return new Response(JSON.stringify(body), { status: result.status === 404 ? 404 : 502, headers: { 'content-type': 'application/json', ...CORS } });
      }
      return new Response(JSON.stringify(result.json), {
        status: 200,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'public, max-age=300, stale-while-revalidate=600',
          ...(result.json.lastModified ? { 'last-modified': result.json.lastModified } : {}),
          ...CORS,
        },
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), { status: 502, headers: { 'content-type': 'application/json', ...CORS } });
    }
  },
};
