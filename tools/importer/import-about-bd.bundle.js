/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-about-bd.js
  var import_about_bd_exports = {};
  __export(import_about_bd_exports, {
    default: () => import_about_bd_default
  });

  // tools/importer/parsers/hero-split.js
  function parse(element, { document }) {
    const img = element.querySelector(".bd-spotlight__image-box img, .bd-spotlight__container-right img");
    const heading = element.querySelector(".bd-spotlight-heading-html h1") || element.querySelector("h1, h2");
    const cells = [];
    const imageFrag = document.createDocumentFragment();
    if (img) {
      imageFrag.appendChild(document.createComment(" field:image "));
      imageFrag.appendChild(img);
    }
    cells.push([imageFrag]);
    const titleFrag = document.createDocumentFragment();
    if (heading) {
      const h1 = document.createElement("h1");
      h1.textContent = heading.textContent.replace(/\s+/g, " ").trim();
      titleFrag.appendChild(document.createComment(" field:title "));
      titleFrag.appendChild(h1);
    }
    cells.push([titleFrag]);
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-split", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/tabs-sections.js
  function parse2(element, { document }) {
    const tabs = Array.from(element.querySelectorAll(":scope > li"));
    const cells = [];
    tabs.forEach((li) => {
      const label = li.textContent.replace(/\s+/g, " ").trim();
      const panelId = (li.getAttribute("id") || "").trim();
      if (!label) return;
      const labelFrag = document.createDocumentFragment();
      labelFrag.appendChild(document.createComment(" field:label "));
      labelFrag.appendChild(document.createTextNode(label));
      const idFrag = document.createDocumentFragment();
      if (panelId) {
        idFrag.appendChild(document.createComment(" field:panelId "));
        idFrag.appendChild(document.createTextNode(panelId));
      }
      cells.push([labelFrag, idFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "tabs-sections", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-icon.js
  function parse3(element, { document }) {
    const cards = Array.from(element.querySelectorAll(".bd-value-list__card-container"));
    const cells = [];
    cards.forEach((card) => {
      const img = card.querySelector("img");
      const desc = card.querySelector(".bd-value-list__description");
      const imageFrag = document.createDocumentFragment();
      if (img) {
        const src = img.getAttribute("src") || "";
        if (/\.svg$/i.test(src)) img.setAttribute("src", `${src}?fmt=svg`);
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const textFrag = document.createDocumentFragment();
      const text = desc ? desc.textContent.replace(/\s+/g, " ").trim() : "";
      if (text) {
        const p = document.createElement("p");
        p.textContent = text;
        textFrag.appendChild(document.createComment(" field:text "));
        textFrag.appendChild(p);
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-icon", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/accordion-timeline.js
  var isEmptyText = (el) => !el.textContent.replace(/\u00a0/g, " ").trim();
  function restoreSrc(img) {
    const src = img.getAttribute("src") || "";
    if (src && !/^(data:image\/|blob:)/i.test(src)) return;
    const holder = img.closest("[data-asset], [data-cmp-src]");
    if (!holder) return;
    let real = holder.getAttribute("data-asset");
    if (!real) {
      const cmpSrc = holder.getAttribute("data-cmp-src");
      if (cmpSrc) real = cmpSrc.replace("{width}", "1200");
    }
    if (!real) return;
    if (real.startsWith("/")) real = `https://www.bd.com${real}`;
    img.setAttribute("src", real);
  }
  function parse4(element, { document }) {
    const items = Array.from(element.querySelectorAll(".cmp-accordion__item"));
    const cells = [];
    items.forEach((item) => {
      const titleEl = item.querySelector(".cmp-accordion__title") || item.querySelector(".cmp-accordion__button");
      const panel = item.querySelector(".cmp-accordion__panel");
      const title = titleEl ? titleEl.textContent.replace(/\s+/g, " ").trim() : "";
      if (!title) return;
      const titleFrag = document.createDocumentFragment();
      titleFrag.appendChild(document.createComment(" field:title "));
      titleFrag.appendChild(document.createTextNode(title));
      const textFrag = document.createDocumentFragment();
      const mediaFrag = document.createDocumentFragment();
      if (panel) {
        const nodes = Array.from(panel.querySelectorAll(".cmp-text p, .cmp-text ul, .cmp-text ol, img")).filter((el) => !el.parentElement.closest(".cmp-text ul, .cmp-text ol, .cmp-text p")).filter((el) => el.tagName === "IMG" || !isEmptyText(el));
        const texts = nodes.filter((node) => node.tagName !== "IMG");
        const images = nodes.filter((node) => node.tagName === "IMG").slice(0, 3);
        if (texts.length) {
          textFrag.appendChild(document.createComment(" field:text "));
          texts.forEach((node) => {
            node.querySelectorAll("img, picture").forEach((img) => img.remove());
            textFrag.appendChild(node);
          });
        }
        images.forEach((img, i) => {
          restoreSrc(img);
          mediaFrag.appendChild(document.createComment(` field:media_image${i + 1} `));
          const p = document.createElement("p");
          p.appendChild(img);
          mediaFrag.appendChild(p);
        });
      }
      cells.push([titleFrag, textFrag, mediaFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "accordion-timeline", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/carousel-text.js
  var clean = (s) => (s || "").replace(/\s+/g, " ").trim();
  function parse5(element, { document }) {
    const slides = Array.from(element.querySelectorAll(".cmp-carousel__item")).filter((slide) => !slide.classList.contains("slick-cloned"));
    const cells = [];
    const seen = /* @__PURE__ */ new Set();
    slides.forEach((slide) => {
      var _a, _b;
      const tags = Array.from(slide.querySelectorAll(".bd-content-card__tag"));
      const label = clean(tags.map((tag) => tag.textContent).join(" ")).replace(/\s+,/g, ",");
      const heading = clean((_a = slide.querySelector(".bd-content-card__heading")) == null ? void 0 : _a.textContent);
      const body = clean((_b = slide.querySelector(".bd-content-card__body")) == null ? void 0 : _b.textContent);
      const title = heading || body;
      if (!label && !title) return;
      const key = `${label}|${title}`.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      const labelFrag = document.createDocumentFragment();
      if (label) {
        labelFrag.appendChild(document.createComment(" field:label "));
        labelFrag.appendChild(document.createTextNode(label));
      }
      const titleFrag = document.createDocumentFragment();
      if (title) {
        titleFrag.appendChild(document.createComment(" field:title "));
        titleFrag.appendChild(document.createTextNode(title));
      }
      cells.push([labelFrag, titleFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "carousel-text", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-alternating.js
  var isEmptyText2 = (el) => !el.textContent.replace(/\u00a0/g, " ").trim();
  function parse6(element, { document }) {
    const cards = Array.from(element.querySelectorAll(":scope > .consolidated-image-card"));
    const cells = [];
    cards.forEach((card) => {
      const img = card.querySelector("img.bd-image-card__image, img");
      const headingEl = card.querySelector(".bd-image-card__heading");
      const details = card.querySelector(".bd-image-card__details");
      const imageFrag = document.createDocumentFragment();
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const titleFrag = document.createDocumentFragment();
      const title = headingEl ? headingEl.textContent.replace(/\s+/g, " ").trim() : "";
      if (title) {
        const h3 = document.createElement("h3");
        h3.textContent = title;
        titleFrag.appendChild(document.createComment(" field:title "));
        titleFrag.appendChild(h3);
      }
      const textFrag = document.createDocumentFragment();
      if (details) {
        const nodes = Array.from(details.children).filter((el) => !isEmptyText2(el));
        if (nodes.length) {
          textFrag.appendChild(document.createComment(" field:text "));
          nodes.forEach((node) => textFrag.appendChild(node));
        }
      }
      cells.push([imageFrag, titleFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-alternating", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-profile.js
  var clean2 = (s) => (s || "").replace(/\s+/g, " ").trim();
  function parse7(element, { document }) {
    const cards = Array.from(element.querySelectorAll("li.bd-content-card-list__card"));
    const cells = [];
    cards.forEach((card) => {
      var _a;
      const img = card.querySelector(".bd-content-card-list__img img, img");
      const anchor = card.querySelector(".bd-content-card-list__heading a[href], a.bd-content-card-list__learnmore-product");
      const headingEl = card.querySelector(".bd-content-card-list__heading");
      const roleEl = card.querySelector(".bd-content-card-list__description");
      const name = clean2((_a = anchor || headingEl) == null ? void 0 : _a.textContent);
      const href = anchor ? anchor.getAttribute("href") : "";
      const role = clean2(roleEl == null ? void 0 : roleEl.textContent);
      const imageFrag = document.createDocumentFragment();
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const titleFrag = document.createDocumentFragment();
      if (name) {
        titleFrag.appendChild(document.createComment(" field:title "));
        titleFrag.appendChild(document.createTextNode(name));
      }
      const linkFrag = document.createDocumentFragment();
      if (href) {
        const a = document.createElement("a");
        a.setAttribute("href", href);
        a.textContent = name || href;
        linkFrag.appendChild(document.createComment(" field:link "));
        linkFrag.appendChild(a);
      }
      const roleFrag = document.createDocumentFragment();
      if (role) {
        roleFrag.appendChild(document.createComment(" field:role "));
        roleFrag.appendChild(document.createTextNode(role));
      }
      cells.push([imageFrag, titleFrag, linkFrag, roleFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-profile", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/bd-cleanup.js
  var ORIGIN = "https://www.bd.com";
  var PLACEHOLDER_RE = /^(data:image\/|blob:)/i;
  var LAZY_IMAGE_ASSETS = {
    "1907_Rutherford.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1897-1920/1907_Rutherford.png",
    "1949_Nebraska.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1940s/1949_Nebraska.png",
    "1951_Canada.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1950s/1951_Canada.png",
    "4340333-left.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1990s/4340333-left.png",
    "58329515.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/2000s/58329515.png",
    "5c1aa56288487.image.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1970s/5c1aa56288487.image.png",
    "Box-Image_406.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/2021-covid-box.png",
    "FLKS.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1980s/FLKS.png",
    "Founders.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1897-1920/Founders.png",
    "Hypak.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1980s/Hypak.png",
    "PRESS-Podium-BDX--CB-Photo-20220908-2_406.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/2022-nyse.png",
    "Plastipak1.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1960s/Plastipak1.png",
    "Singapore.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1980s/Singapore.png",
    "Syringe_1920s.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1920s/Syringe_1920s.png",
    "Vacutainer.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1990s/Vacutainer.png",
    "bd-nano-ultra-fine-pen-needles-320122_rc0_201191783.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/2010s/bd-nano-ultra-fine-pen-needles-320122_rc0_201191783.png",
    "stock_certificate.png": "/content/dam/bd-assets/bd-com/en-us/images/corporate/timeline/1960s/stock_certificate.png"
  };
  function absolutize(path) {
    if (!path) return path;
    if (/^https?:\/\//i.test(path)) return path;
    if (path.startsWith("//")) return `https:${path}`;
    return `${ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
  }
  function removeAll(root, selectors) {
    selectors.forEach((sel) => {
      root.querySelectorAll(sel).forEach((el) => el.remove());
    });
  }
  function liftPageRoot(element) {
    const root = element.querySelector(".root.container.responsivegrid");
    if (!root) return;
    const widget = root.closest(".uwy, .userway_buttons_wrapper, #userwayLstIcon, #userwayAccessibilityIcon");
    if (!widget) return;
    const body = element.ownerDocument.body || element;
    let top = widget;
    while (top.parentElement && top.parentElement !== body && top.parentElement.closest(".uwy, .userway_buttons_wrapper")) {
      top = top.parentElement;
    }
    top.parentNode.insertBefore(root, top);
  }
  function restoreLazyImages(element) {
    element.querySelectorAll("img").forEach((img) => {
      const src = img.getAttribute("src") || "";
      if (src && !PLACEHOLDER_RE.test(src)) return;
      const holder = img.closest("[data-asset], [data-cmp-src]");
      let real = null;
      if (holder) {
        const asset = holder.getAttribute("data-asset");
        const cmpSrc = holder.getAttribute("data-cmp-src");
        if (asset) real = asset;
        else if (cmpSrc) real = cmpSrc.replace("{width}", "1200").replace(/\{\.width\}/, ".1200");
      }
      if (!real) {
        const key = img.getAttribute("title") || img.getAttribute("alt") || holder && holder.getAttribute("data-title");
        if (key && LAZY_IMAGE_ASSETS[key]) real = LAZY_IMAGE_ASSETS[key];
      }
      if (real) {
        img.setAttribute("src", absolutize(real));
        img.classList.remove("cmp-image__image--is-loading");
      }
    });
  }
  function convertHeadings(element, document) {
    element.querySelectorAll(".bd-product-page-heading").forEach((wrapper) => {
      const source = wrapper.querySelector(".component-heading") || wrapper;
      const text = source.textContent.replace(/\s+/g, " ").trim();
      if (!text) {
        wrapper.remove();
        return;
      }
      const h2 = document.createElement("h2");
      h2.textContent = text;
      wrapper.replaceWith(h2);
    });
    element.querySelectorAll(".bd-custom-carousel_header > .bd-custom-carousel_heading:first-child").forEach((cell) => {
      const text = cell.textContent.replace(/\s+/g, " ").trim();
      if (!text) return;
      const h2 = document.createElement("h2");
      h2.textContent = text;
      cell.replaceWith(h2);
    });
    element.querySelectorAll("h1").forEach((h1) => {
      if (h1.closest(".bd-spotlight-new")) return;
      const h2 = document.createElement("h2");
      h2.innerHTML = h1.innerHTML;
      h1.replaceWith(h2);
    });
  }
  function flattenNestedBold(element) {
    element.querySelectorAll("span.boostedblue-font-color").forEach((span) => {
      if (!span.textContent.trim()) return;
      const strong = element.ownerDocument.createElement("strong");
      strong.append(...span.childNodes);
      span.replaceWith(strong);
    });
    [...element.querySelectorAll("b b, b strong, strong b, strong strong")].reverse().forEach((el) => {
      el.replaceWith(...el.childNodes);
    });
  }
  function transform(hookName, element, payload) {
    const document = element.ownerDocument || payload.document;
    if (hookName === "beforeTransform") {
      liftPageRoot(element);
      removeAll(element, [
        // global header / footer experience fragments
        ".bd-experiencefragment:has(.cmp-experiencefragment--header)",
        ".bd-experiencefragment:has(.cmp-experiencefragment--footer)",
        ".cmp-experiencefragment--header",
        ".cmp-experiencefragment--footer",
        "header",
        "footer",
        ".bd-header",
        ".bd-footer",
        // OneTrust cookie consent
        "#onetrust-consent-sdk",
        "#onetrust-banner-sdk",
        "#onetrust-pc-sdk",
        "#onetrust-style",
        ".onetrust-pc-dark-filter",
        // Algolia global search overlay
        ".bd-algolia-globalsearch",
        // contact-us / video / product modals and popups
        "#popup_video_modal",
        ".selected-products-popup",
        '[class*="contact-us-modal"]',
        '[id*="contact-us-modal"]',
        '[class*="contactus-modal"]',
        ".modal",
        '[role="dialog"]',
        // skip links
        "a.skip-link",
        ".skip-link",
        ".skip-to-content",
        ".cmp-skip-link",
        'a[href="#main-content"]',
        'a[href="#main"]',
        // accessibility / tracking widgets
        ".uwy",
        ".userway_buttons_wrapper",
        "#userwayLstIcon",
        "#userwayAccessibilityIcon",
        // scripts, styles, frames
        "script",
        "style",
        "noscript",
        "link",
        "iframe",
        // carousel chrome: slick clones, dots, arrows
        ".slick-cloned",
        ".slick-dots",
        ".slick-arrow",
        ".custom-appendArrows",
        ".custom-appendArrows-next",
        // load more buttons
        ".bd-content-card-list__loadmore",
        'button[class*="loadmore"]',
        'button[id*="loadmore"]'
      ]);
      restoreLazyImages(element);
      convertHeadings(element, document);
      flattenNestedBold(element);
    }
    if (hookName === "afterTransform") {
      removeAll(element, [
        "script",
        "style",
        "noscript",
        "link",
        "iframe",
        ".slick-cloned",
        ".slick-dots",
        ".slick-arrow",
        ".bd-content-card-list__loadmore",
        "#onetrust-consent-sdk"
      ]);
      element.querySelectorAll("[data-cmp-data-layer], [data-cmp-clickable], [data-cmp-lazy], [data-cmp-hook-image], [data-uw-s19-ignore]").forEach((el) => {
        [
          "data-cmp-data-layer",
          "data-cmp-clickable",
          "data-cmp-lazy",
          "data-cmp-lazythreshold",
          "data-cmp-hook-image",
          "data-uw-s19-ignore"
        ].forEach((attr) => el.removeAttribute(attr));
      });
      element.querySelectorAll("[onclick]").forEach((el) => el.removeAttribute("onclick"));
    }
  }

  // tools/importer/transformers/bd-sections.js
  var MARKER_ATTR = "data-excat-section-id";
  var FIRST_ATTR = "data-excat-section-first";
  var SECTION_TABS = {
    "s3-our-company": "aboutbd",
    "s4-ethics": "aboutbd",
    "s5-values": "aboutbd",
    "s6-history": "aboutbd",
    "s7-honors": "aboutbd",
    "s8-segments": "segments",
    "s9-leadership": "leadership",
    "s10-board": "boardofdirectors"
  };
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      if (!sel) continue;
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch (e) {
      }
    }
    return null;
  }
  function getTab(section, el) {
    if (SECTION_TABS[section.id]) return SECTION_TABS[section.id];
    const panel = el && el.closest ? el.closest("div.cmp-tabs__tabpanel[id]") : null;
    return panel ? panel.id : null;
  }
  function getMetadataCells(section) {
    const cells = {};
    if (section.style) cells.style = section.style;
    if (section.tab) cells.tab = section.tab;
    return Object.keys(cells).length ? cells : null;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && template.sections;
    if (!sections || sections.length < 2) return;
    const document = element.ownerDocument || payload.document;
    if (hookName === "beforeTransform") {
      const resolved = sections.map((section) => {
        const el = findSectionElement(element, section);
        return { section, el, tab: getTab(section, el) };
      });
      for (let i = resolved.length - 1; i >= 0; i -= 1) {
        const { section, el, tab } = resolved[i];
        if (!el || !el.parentNode) continue;
        const needsMeta = !!(section.style || tab);
        if (i === 0 && !needsMeta) continue;
        const hr = document.createElement("hr");
        if (needsMeta) {
          hr.setAttribute(MARKER_ATTR, section.id);
          if (tab) hr.setAttribute("data-excat-section-tab", tab);
        }
        if (i === 0) hr.setAttribute(FIRST_ATTR, "true");
        el.parentNode.insertBefore(hr, el);
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const marker = element.querySelector(`hr[${MARKER_ATTR}="${section.id}"]`);
        if (!marker) continue;
        const tab = marker.getAttribute("data-excat-section-tab") || SECTION_TABS[section.id] || null;
        const cells = getMetadataCells({ style: section.style, tab });
        if (cells) {
          const meta = WebImporter.Blocks.createBlock(document, {
            name: "Section Metadata",
            cells
          });
          marker.after(meta);
        }
        marker.removeAttribute(MARKER_ATTR);
        marker.removeAttribute("data-excat-section-tab");
        if (marker.hasAttribute(FIRST_ATTR)) {
          marker.remove();
        }
      }
    }
  }

  // tools/importer/import-about-bd.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "hero-split": parse,
    "tabs-sections": parse2,
    "cards-icon": parse3,
    "accordion-timeline": parse4,
    "carousel-text": parse5,
    "cards-alternating": parse6,
    "cards-profile": parse7
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_about_bd_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      WebImporter.rules.createMetadata(main, document);
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_about_bd_exports);
})();
