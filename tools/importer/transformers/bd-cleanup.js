/* eslint-disable */
/* global WebImporter */

/**
 * BD (www.bd.com) cleanup transformer.
 *
 * beforeTransform: remove site chrome and widgets, repair malformed wrappers,
 * restore lazy-loaded image sources and normalise headings so parsers and
 * default content see authorable markup.
 * afterTransform: strip leftover non-authorable elements and tracking attributes.
 */

const ORIGIN = 'https://www.bd.com';
// Lazy placeholders: data:image/gif on AEM core images, blob: URLs once the
// live page has rendered them (Bright Data snapshots).
const PLACEHOLDER_RE = /^(data:image\/|blob:)/i;

// Fallback map (data-title / alt -> data-asset path) captured from
// tools/importer/bd-snapshots/www.bd.com/en-us/about-bd.html, used when the
// lazy image wrapper has lost its data-cmp-src / data-asset attributes.
const LAZY_IMAGE_ASSETS = {
  '1907_Rutherford.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1897-1920/1907_Rutherford.png',
  '1949_Nebraska.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1940s/1949_Nebraska.png',
  '1951_Canada.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1950s/1951_Canada.png',
  '4340333-left.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1990s/4340333-left.png',
  '58329515.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/2000s/58329515.png',
  '5c1aa56288487.image.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1970s/5c1aa56288487.image.png',
  'Box-Image_406.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/2021-covid-box.png',
  'FLKS.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1980s/FLKS.png',
  'Founders.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1897-1920/Founders.png',
  'Hypak.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1980s/Hypak.png',
  'PRESS-Podium-BDX--CB-Photo-20220908-2_406.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/2022-nyse.png',
  'Plastipak1.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1960s/Plastipak1.png',
  'Singapore.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1980s/Singapore.png',
  'Syringe_1920s.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1920s/Syringe_1920s.png',
  'Vacutainer.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1990s/Vacutainer.png',
  'bd-nano-ultra-fine-pen-needles-320122_rc0_201191783.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/2010s/bd-nano-ultra-fine-pen-needles-320122_rc0_201191783.png',
  'stock_certificate.png': '/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1960s/stock_certificate.png',
};

function absolutize(path) {
  if (!path) return path;
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('//')) return `https:${path}`;
  return `${ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

function removeAll(root, selectors) {
  selectors.forEach((sel) => {
    root.querySelectorAll(sel).forEach((el) => el.remove());
  });
}

/**
 * The scraped DOM nests the page root inside the UserWay accessibility widget.
 * Lift the page root out to <body> before the widget is removed.
 */
function liftPageRoot(element) {
  const root = element.querySelector('.root.container.responsivegrid');
  if (!root) return;
  const widget = root.closest('.uwy, .userway_buttons_wrapper, #userwayLstIcon, #userwayAccessibilityIcon');
  if (!widget) return;
  const body = element.ownerDocument.body || element;
  let top = widget;
  while (top.parentElement && top.parentElement !== body && top.parentElement.closest('.uwy, .userway_buttons_wrapper')) {
    top = top.parentElement;
  }
  top.parentNode.insertBefore(root, top);
}

/** Restore real image URLs on AEM core lazy images (data:image/gif placeholders). */
function restoreLazyImages(element) {
  element.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    if (src && !PLACEHOLDER_RE.test(src)) return;
    const holder = img.closest('[data-asset], [data-cmp-src]');
    let real = null;
    if (holder) {
      const asset = holder.getAttribute('data-asset');
      const cmpSrc = holder.getAttribute('data-cmp-src');
      if (asset) real = asset;
      else if (cmpSrc) real = cmpSrc.replace('{width}', '1200').replace(/\{\.width\}/, '.1200');
    }
    if (!real) {
      const key = img.getAttribute('title') || img.getAttribute('alt')
        || (holder && holder.getAttribute('data-title'));
      if (key && LAZY_IMAGE_ASSETS[key]) real = LAZY_IMAGE_ASSETS[key];
    }
    if (real) {
      img.setAttribute('src', absolutize(real));
      img.classList.remove('cmp-image__image--is-loading');
    }
  });
}

/** .bd-product-page-heading blocks are styled divs, not headings: convert to H2. */
function convertHeadings(element, document) {
  element.querySelectorAll('.bd-product-page-heading').forEach((wrapper) => {
    const source = wrapper.querySelector('.component-heading') || wrapper;
    const text = source.textContent.replace(/\s+/g, ' ').trim();
    if (!text) {
      wrapper.remove();
      return;
    }
    const h2 = document.createElement('h2');
    h2.textContent = text;
    wrapper.replaceWith(h2);
  });

  // "Honors and Recognition": the carousel header's first cell is a styled div.
  element.querySelectorAll('.bd-custom-carousel_header > .bd-custom-carousel_heading:first-child').forEach((cell) => {
    const text = cell.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return;
    const h2 = document.createElement('h2');
    h2.textContent = text;
    cell.replaceWith(h2);
  });

  // "Our Values" h1 (and any other h1 outside the hero) becomes H2 so the
  // hero H1 stays the only H1 on the page.
  element.querySelectorAll('h1').forEach((h1) => {
    if (h1.closest('.bd-spotlight-new')) return;
    const h2 = document.createElement('h2');
    h2.innerHTML = h1.innerHTML;
    h1.replaceWith(h2);
  });
}

/**
 * The AEM RTE nests bold tags (<b><b><b>1986</b></b></b>); markdown conversion
 * turns the inner ones into literal "__" markers. Unwrap bold inside bold.
 */
function flattenNestedBold(element) {
  // Timeline year prefixes are bold blue spans (span.boostedblue-font-color),
  // often without a <b>: make each one <strong> so the emphasis survives.
  element.querySelectorAll('span.boostedblue-font-color').forEach((span) => {
    if (!span.textContent.trim()) return;
    const strong = element.ownerDocument.createElement('strong');
    strong.append(...span.childNodes);
    span.replaceWith(strong);
  });
  [...element.querySelectorAll('b b, b strong, strong b, strong strong')].reverse().forEach((el) => {
    el.replaceWith(...el.childNodes);
  });
}

export default function transform(hookName, element, payload) {
  const document = element.ownerDocument || payload.document;

  if (hookName === 'beforeTransform') {
    liftPageRoot(element);

    removeAll(element, [
      // global header / footer experience fragments
      '.bd-experiencefragment:has(.cmp-experiencefragment--header)',
      '.bd-experiencefragment:has(.cmp-experiencefragment--footer)',
      '.cmp-experiencefragment--header',
      '.cmp-experiencefragment--footer',
      'header',
      'footer',
      '.bd-header',
      '.bd-footer',
      // OneTrust cookie consent
      '#onetrust-consent-sdk',
      '#onetrust-banner-sdk',
      '#onetrust-pc-sdk',
      '#onetrust-style',
      '.onetrust-pc-dark-filter',
      // Algolia global search overlay
      '.bd-algolia-globalsearch',
      // contact-us / video / product modals and popups
      '#popup_video_modal',
      '.selected-products-popup',
      '[class*="contact-us-modal"]',
      '[id*="contact-us-modal"]',
      '[class*="contactus-modal"]',
      '.modal',
      '[role="dialog"]',
      // skip links
      'a.skip-link',
      '.skip-link',
      '.skip-to-content',
      '.cmp-skip-link',
      'a[href="#main-content"]',
      'a[href="#main"]',
      // accessibility / tracking widgets
      '.uwy',
      '.userway_buttons_wrapper',
      '#userwayLstIcon',
      '#userwayAccessibilityIcon',
      // scripts, styles, frames
      'script',
      'style',
      'noscript',
      'link',
      'iframe',
      // carousel chrome: slick clones, dots, arrows
      '.slick-cloned',
      '.slick-dots',
      '.slick-arrow',
      '.custom-appendArrows',
      '.custom-appendArrows-next',
      // load more buttons
      '.bd-content-card-list__loadmore',
      'button[class*="loadmore"]',
      'button[id*="loadmore"]',
    ]);

    restoreLazyImages(element);
    convertHeadings(element, document);
    flattenNestedBold(element);
  }

  if (hookName === 'afterTransform') {
    removeAll(element, [
      'script',
      'style',
      'noscript',
      'link',
      'iframe',
      '.slick-cloned',
      '.slick-dots',
      '.slick-arrow',
      '.bd-content-card-list__loadmore',
      '#onetrust-consent-sdk',
    ]);

    // tracking / framework attributes
    element.querySelectorAll('[data-cmp-data-layer], [data-cmp-clickable], [data-cmp-lazy], [data-cmp-hook-image], [data-uw-s19-ignore]').forEach((el) => {
      ['data-cmp-data-layer', 'data-cmp-clickable', 'data-cmp-lazy', 'data-cmp-lazythreshold',
        'data-cmp-hook-image', 'data-uw-s19-ignore'].forEach((attr) => el.removeAttribute(attr));
    });
    element.querySelectorAll('[onclick]').forEach((el) => el.removeAttribute('onclick'));
  }
}
