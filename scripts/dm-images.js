/*
 * Dynamic Media with OpenAPI images (delivery by reference, aem.live "Approach B").
 *
 * Authors store a Dynamic Media delivery URL as a link (the "… Dynamic Media URL" fields of the
 * block models, or a link in rich text), e.g.
 *   <a href="https://delivery-p9652-e115365.adobeaemcloud.com/adobe/assets/
 *            urn:aaid:aem:…/as/hero.avif">Alt text</a>
 * decorateDmImages() turns such links into responsive <picture> elements before blocks are
 * decorated. Blocks use createPicture() instead of createOptimizedPicture() so Dynamic Media
 * images keep their delivery URL while media bus images behave exactly as before.
 */
import { createOptimizedPicture } from './aem.js';

const DM_PATH = /^\/adobe\/assets\/urn:aaid:aem:[^/]+\/(original\/)?as\/[^/]+$/;

/**
 * Production hosts whose CDN routes /adobe/assets/* to Dynamic Media (same-origin delivery
 * for the best LCP). Leave empty until the CDN rule exists.
 */
const SAME_ORIGIN_HOSTS = [];

const DEFAULT_BREAKPOINTS = [
  { media: '(min-width: 1200px)', width: '2000' },
  { media: '(min-width: 600px)', width: '1200' },
  { width: '750' },
];

/**
 * Whether a URL is a Dynamic Media with OpenAPI image delivery URL.
 * @param {string} href URL
 * @returns {boolean}
 */
export function isDmUrl(href) {
  try {
    return DM_PATH.test(new URL(href, window.location.href).pathname);
  } catch (e) {
    return false;
  }
}

function dmUrl(href, width, smartcrop) {
  const url = new URL(href, window.location.href);
  // "…/original/as/" returns the stored binary and ignores width; "…/as/" renders a rendition
  url.pathname = url.pathname.replace(/\/original\/as\//, '/as/');
  if (SAME_ORIGIN_HOSTS.includes(window.location.hostname)) url.host = window.location.host;
  url.searchParams.set('width', String(width));
  url.searchParams.set('preferwebp', 'true');
  url.searchParams.set('quality', '80');
  if (smartcrop) url.searchParams.set('smartcrop', smartcrop);
  return url.href;
}

/**
 * Responsive picture for a Dynamic Media asset.
 * @param {string} href delivery URL
 * @param {string} alt alternative text ('' for decorative images)
 * @param {boolean} eager true for the LCP image
 * @param {Array} breakpoints [{ media, width, smartcrop }] – the last entry is the <img>
 * @returns {Element} picture
 */
export function dmPicture(href, alt = '', eager = false, breakpoints = DEFAULT_BREAKPOINTS) {
  const picture = document.createElement('picture');
  breakpoints.forEach((bp, i) => {
    if (i < breakpoints.length - 1) {
      const source = document.createElement('source');
      if (bp.media) source.media = bp.media;
      source.srcset = dmUrl(href, bp.width, bp.smartcrop);
      picture.append(source);
    } else {
      const img = document.createElement('img');
      img.src = dmUrl(href, bp.width, bp.smartcrop);
      img.alt = alt;
      img.loading = eager ? 'eager' : 'lazy';
      if (eager) img.fetchPriority = 'high';
      picture.append(img);
    }
  });
  return picture;
}

/**
 * Drop-in replacement for createOptimizedPicture() that keeps Dynamic Media URLs.
 * @param {string} src image URL
 * @param {string} alt alternative text
 * @param {boolean} eager load eagerly
 * @param {Array} breakpoints same format as createOptimizedPicture()
 * @returns {Element} picture
 */
export function createPicture(src, alt = '', eager = false, breakpoints = DEFAULT_BREAKPOINTS) {
  if (isDmUrl(src)) return dmPicture(src, alt, eager, breakpoints);
  return createOptimizedPicture(src, alt, eager, breakpoints);
}

/**
 * The DAM image a Dynamic Media field overrides: the picture (or paragraph holding only a
 * picture) right before it in the same cell. The block models place each "… Dynamic Media URL"
 * field directly after its image field, in the same cell (element grouping).
 * @param {Element} el the Dynamic Media link, or the paragraph holding it
 * @returns {Element|null} element to replace
 */
function overriddenImage(el) {
  const prev = el.previousElementSibling;
  if (!prev || prev.hasAttribute('data-dm')) return null;
  if (prev.tagName === 'PICTURE') return prev;
  const onlyPicture = prev.tagName === 'P' && prev.children.length === 1
    && prev.firstElementChild.tagName === 'PICTURE' && !prev.textContent.trim();
  return onlyPicture ? prev : null;
}

/** Keeps Universal Editor instrumentation when an element is replaced. */
function copyInstrumentation(from, to) {
  [...from.attributes]
    .filter(({ name }) => name.startsWith('data-aue-') || name.startsWith('data-richtext-'))
    .forEach(({ name, value }) => to.setAttribute(name, value));
}

/**
 * Converts links to Dynamic Media images into pictures. The link text (or title) is the alt
 * text; a link whose text is the URL itself reuses the alt text of the DAM image it replaces,
 * or gives a decorative image (alt="").
 * A Dynamic Media link right after a DAM image in the same cell replaces that image.
 * Images in the first section load eagerly (LCP), all others lazily.
 * The source row of a video block is left alone (it is the video, not an image).
 * @param {Element} main main element
 */
export function decorateDmImages(main) {
  main.querySelectorAll('a[href]').forEach((a) => {
    if (!isDmUrl(a.href) || a.closest('.video > div:first-child')) return;
    const label = a.textContent.trim();
    const isUrlText = label === a.href || label === a.getAttribute('href');
    const parent = a.parentElement;
    const el = parent && parent.tagName === 'P' && parent.textContent.trim() === label ? parent : a;
    const replaced = overriddenImage(el);
    const replacedImg = replaced?.querySelector('img');
    const alt = a.title || (isUrlText ? '' : label) || replacedImg?.alt || '';
    const section = a.closest('main > div');
    const picture = dmPicture(a.href, alt, !!section && section === main.firstElementChild);
    picture.setAttribute('data-dm', '');
    const img = picture.querySelector('img');
    if (replacedImg) copyInstrumentation(replacedImg, img);
    copyInstrumentation(a, img); // the Dynamic Media field wins when both are instrumented
    replaced?.remove();
    el.replaceWith(picture);
  });
}
