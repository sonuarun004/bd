/* eslint-disable */
/* global WebImporter */

import heroSplitParser from './parsers/hero-split.js';
import tabsSectionsParser from './parsers/tabs-sections.js';
import cardsIconParser from './parsers/cards-icon.js';
import accordionTimelineParser from './parsers/accordion-timeline.js';
import carouselTextParser from './parsers/carousel-text.js';
import cardsAlternatingParser from './parsers/cards-alternating.js';
import cardsProfileParser from './parsers/cards-profile.js';
import cleanupTransformer from './transformers/bd-cleanup.js';
import sectionsTransformer from './transformers/bd-sections.js';

const PAGE_TEMPLATE = {
  "name": "about-bd",
  "urls": [
    "https://www.bd.com/en-us/about-bd"
  ],
  "representativeUrl": "https://www.bd.com/en-us/about-bd",
  "description": "Corporate landing page: spotlight hero, section-driven tabs (About BD, Segments, Leadership, Board of Directors) with icon cards, timeline accordion, text carousel, alternating image cards and profile cards.",
  "urlPattern": "/en-us/*",
  "blocks": [
    {
      "name": "hero-split",
      "instances": [
        ".bd-spotlight-new"
      ]
    },
    {
      "name": "tabs-sections",
      "instances": [
        ".bd-tabs .cmp-tabs__tablist"
      ]
    },
    {
      "name": "cards-icon",
      "instances": [
        ".bd-values-mission-list .bd-value-list__list-container"
      ]
    },
    {
      "name": "accordion-timeline",
      "instances": [
        ".bd-accordian-faq"
      ]
    },
    {
      "name": "carousel-text",
      "instances": [
        ".bd-custom-carousel .bd-custom-carousel-container"
      ]
    },
    {
      "name": "cards-alternating",
      "instances": [
        "div.cmp-tabs__tabpanel#segments .cmp-container-responsive > div:has(> .consolidated-image-card)"
      ]
    },
    {
      "name": "cards-profile",
      "instances": [
        ".bd-content-card-list"
      ]
    }
  ],
  "sections": [
    {
      "id": "s1-hero",
      "name": "Hero",
      "selector": [
        ".bd-spotlight-new"
      ],
      "style": null,
      "blocks": [
        "hero-split"
      ],
      "defaultContent": []
    },
    {
      "id": "s2-tabs",
      "name": "Tabs",
      "selector": [
        ".bd-tabs .cmp-tabs__tablist"
      ],
      "style": null,
      "blocks": [
        "tabs-sections"
      ],
      "defaultContent": []
    },
    {
      "id": "s3-our-company",
      "name": "Our Company (tab aboutbd)",
      "selector": [
        "div.cmp-tabs__tabpanel#aboutbd .bd-container__simple-image > .bd-container.bd-container-default-spacing:not(.bd-container__grey)"
      ],
      "style": "split",
      "blocks": [],
      "defaultContent": [
        ".bd-product-page-heading",
        ".cmp-text"
      ]
    },
    {
      "id": "s4-ethics",
      "name": "Ethics and Compliance (tab aboutbd)",
      "selector": [
        "div.cmp-tabs__tabpanel#aboutbd .bd-container__simple-image:not(#value) > .bd-container.bd-container__grey.bd-container-default-spacing"
      ],
      "style": "light-grey, split",
      "blocks": [],
      "defaultContent": [
        ".bd-product-page-heading",
        ".cmp-text"
      ]
    },
    {
      "id": "s5-values",
      "name": "Our Values (tab aboutbd)",
      "selector": [
        "div.cmp-tabs__tabpanel#aboutbd #value > .bd-values-mission-list"
      ],
      "style": null,
      "blocks": [
        "cards-icon"
      ],
      "defaultContent": [
        ".bd-value-list__container > h1"
      ]
    },
    {
      "id": "s6-history",
      "name": "BD: A history of innovation (tab aboutbd)",
      "selector": [
        "div.cmp-tabs__tabpanel#aboutbd #value > .bd-container__grey"
      ],
      "style": "light-grey, split",
      "blocks": [
        "accordion-timeline"
      ],
      "defaultContent": [
        ".bd-container__heading-width"
      ]
    },
    {
      "id": "s7-honors",
      "name": "Honors and Recognition (tab aboutbd)",
      "selector": [
        "div.cmp-tabs__tabpanel#aboutbd .bd-container.responsivegrid:has(> .cmp-container > .bd-custom-carousel)"
      ],
      "style": null,
      "blocks": [
        "carousel-text"
      ],
      "defaultContent": [
        ".bd-custom-carousel_header .bd-custom-carousel_heading"
      ]
    },
    {
      "id": "s8-segments",
      "name": "Segments (tab segments)",
      "selector": [
        "div.cmp-tabs__tabpanel#segments"
      ],
      "style": null,
      "blocks": [
        "cards-alternating"
      ],
      "defaultContent": []
    },
    {
      "id": "s9-leadership",
      "name": "Executive Leadership (tab leadership)",
      "selector": [
        "div.cmp-tabs__tabpanel#leadership"
      ],
      "style": "split",
      "blocks": [
        "cards-profile"
      ],
      "defaultContent": [
        ".bd-product-page-heading"
      ]
    },
    {
      "id": "s10-board",
      "name": "Board of Directors (tab boardofdirectors)",
      "selector": [
        "div.cmp-tabs__tabpanel#boardofdirectors"
      ],
      "style": "split",
      "blocks": [
        "cards-profile"
      ],
      "defaultContent": [
        ".bd-product-page-heading"
      ]
    }
  ]
};

const parsers = {
  'hero-split': heroSplitParser,
  'tabs-sections': tabsSectionsParser,
  'cards-icon': cardsIconParser,
  'accordion-timeline': accordionTimelineParser,
  'carousel-text': carouselTextParser,
  'cards-alternating': cardsAlternatingParser,
  'cards-profile': cardsProfileParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (bd-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    WebImporter.rules.createMetadata(main, document);
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
