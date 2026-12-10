/*
 * Client-side parsing of Edge Delivery pages (approach C).
 *
 * A channel fetches <origin>/<path>.plain.html straight from Edge Delivery and turns it
 * into JSON on its own side: no backend. Works in browsers (DOMParser) and in Node
 * (pass a parser, e.g. linkedom's parseHTML).
 *
 *   import { fetchPage } from './plain-client.js';
 *   const page = await fetchPage('/en-us/about-bd');
 *
 * Trade-off (by design of this approach): blocks come back as positional rows and
 * cells, not named fields; page metadata (title, description) is not part of
 * .plain.html; parsing follows the delivered markup, so markup changes affect channels.
 *
 * Cross-origin browser use needs `access-control-allow-origin` on *.plain.html,
 * configured in the site's custom headers.
 */

export const DEFAULT_ORIGIN = 'https://main--bd--sonuarun004.aem.live';

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

function abs(url, base) {
  if (!url) return null;
  try {
    const u = new URL(url, base);
    // drop Edge Delivery image resize parameters; channels pick their own size
    if (/\/media_[0-9a-f]+\./.test(u.pathname)) u.search = '';
    return u.toString();
  } catch {
    return url;
  }
}

const images = (el, base) => [...el.querySelectorAll('img')]
  .map((img) => ({ src: abs(img.getAttribute('src'), base), alt: img.getAttribute('alt') || '' }));
const links = (el, base) => [...el.querySelectorAll('a[href]')]
  .map((a) => ({ text: clean(a.textContent), href: abs(a.getAttribute('href'), base) }));

/** One block cell: text, html, and any images / links found in it. */
function cell(el, base) {
  const out = { text: clean(el.textContent) };
  const imgs = images(el, base);
  const html = el.innerHTML.trim();
  // keep markup only when it carries formatting; image-only cells are described by `images`
  if (html && html !== out.text && !(imgs.length && !out.text)) out.html = html;
  if (imgs.length) out.images = imgs;
  const lnks = links(el, base);
  if (lnks.length) out.links = lnks;
  return out;
}

function node(el, base) {
  const tag = el.tagName.toLowerCase();
  if (tag === 'div' && el.classList.length) {
    const [name, ...options] = [...el.classList];
    const rows = [...el.children].map((row) => [...row.children].map((c) => cell(c, base)));
    return {
      type: 'block', name, ...(options.length ? { options } : {}), rows,
    };
  }
  if (/^h[1-6]$/.test(tag)) return { type: 'heading', level: Number(tag[1]), text: clean(el.textContent) };
  if (tag === 'ul' || tag === 'ol') {
    return { type: 'list', ordered: tag === 'ol', items: [...el.children].map((li) => clean(li.textContent)) };
  }
  const imgs = images(el, base);
  const lnks = links(el, base);
  const text = clean(el.textContent);
  if (imgs.length === 1 && !text) return { type: 'image', ...imgs[0] };
  if (lnks.length === 1 && lnks[0].text === text) return { type: 'link', ...lnks[0] };
  return { type: 'paragraph', text, html: el.innerHTML.trim() };
}

/**
 * Parse .plain.html into sections → content nodes.
 * @param {string} html  the .plain.html body
 * @param {object} opts  { url, parse } – url of the page (resolves relative links/images);
 *                       parse(html) → Document (defaults to the browser DOMParser)
 */
export function parsePlainHtml(html, { url, parse } = {}) {
  const toDoc = parse || ((h) => new DOMParser().parseFromString(h, 'text/html'));
  const doc = toDoc(`<html><body>${html}</body></html>`);
  const sections = [...doc.body.children].filter((s) => s.tagName === 'DIV').map((sec, i) => {
    const s = { index: i };
    const style = [...sec.classList];
    if (style.length) s.style = style;
    [...sec.attributes].filter((a) => a.name.startsWith('data-')).forEach((a) => { s[a.name.slice(5)] = a.value; });
    s.content = [...sec.children].map((el) => node(el, url));
    return s;
  }).filter((s) => s.content.length);
  return { path: new URL(url).pathname, url, sections };
}

/** Fetch a page's .plain.html from Edge Delivery and parse it. */
export async function fetchPage(path, { origin = DEFAULT_ORIGIN, parse, fetchImpl = fetch } = {}) {
  const url = `${origin}${path}`;
  const resp = await fetchImpl(`${url}.plain.html`);
  if (!resp.ok) throw new Error(`${path}: HTTP ${resp.status}`);
  return parsePlainHtml(await resp.text(), { url, parse });
}

/** The raw Markdown of a page (.md) – for channels that render Markdown themselves. */
export async function fetchMarkdown(path, { origin = DEFAULT_ORIGIN, fetchImpl = fetch } = {}) {
  const resp = await fetchImpl(`${origin}${path}.md`);
  if (!resp.ok) throw new Error(`${path}: HTTP ${resp.status}`);
  return resp.text();
}
