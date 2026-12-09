/*
 * Page-to-JSON converter for Edge Delivery (xwalk / Universal Editor) pages.
 *
 * Input: a DOM Document of the published page (full HTML or .plain.html) plus the
 * site's component models, definitions and filters (component-*.json).
 * Output: a channel-neutral JSON object. Block cells are mapped to the field names
 * of the block's Universal Editor model, following the xwalk rendering rules:
 *   - one row per field for single-model blocks, one row per item for container blocks
 *   - fields named <base>Alt / <base>Type / <base>Text / <base>Title / <base>MimeType
 *     collapse into the <base> field's cell
 *   - fields named <group>_<name> share one cell
 *
 * Runtime-neutral: works in browsers, Node 18+ and edge workers (with linkedom).
 */

const COLLAPSE_SUFFIXES = ['MimeType', 'Type', 'Text', 'Title', 'Alt'];
const NOT_BLOCKS = new Set(['section-metadata', 'metadata']);

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

/** Absolute URL; image delivery query params (width, format, optimize) are dropped. */
function absolute(url, base, { stripQuery = false } = {}) {
  if (!url) return null;
  try {
    const u = new URL(url, base);
    if (stripQuery) u.search = '';
    return u.toString();
  } catch {
    return url;
  }
}

/** Index the models so a block name resolves to its model(s). */
export function createModelIndex({ models = [], definition = {}, filters = [] }) {
  const modelById = new Map(models.map((m) => [m.id, m]));
  const filterById = new Map(filters.map((f) => [f.id, f.components || []]));
  const defById = new Map();
  (definition.groups || []).forEach((g) => (g.components || []).forEach((c) => {
    const tpl = c.plugins?.xwalk?.page?.template || {};
    defById.set(c.id, { model: tpl.model, filter: tpl.filter, name: tpl.name || c.title });
  }));

  return {
    resolve(blockName) {
      const def = defById.get(blockName);
      if (!def) return null;
      if (def.model && modelById.has(def.model)) {
        return { kind: 'single', model: modelById.get(def.model) };
      }
      if (def.filter) {
        const itemIds = filterById.get(def.filter) || [];
        const items = itemIds
          .map((id) => ({ id, model: modelById.get(defById.get(id)?.model) }))
          .filter((it) => it.model);
        return { kind: 'container', itemModels: items.map((it) => it.model), items };
      }
      return null;
    },
    section: modelById.get('section') || null,
  };
}

/**
 * Turn a model's field list into cell descriptors:
 * [{ name, component, collapsed: {suffix: fieldName}, group: [fields] | null }]
 */
export function cellsFor(model) {
  const fields = (model?.fields || []).filter((f) => f.name && f.component !== 'tab' && f.name !== 'classes' && !f.name.startsWith('classes_'));
  const names = new Set(fields.map((f) => f.name));
  const isCollapsed = (name) => COLLAPSE_SUFFIXES
    .some((sfx) => name.endsWith(sfx) && names.has(name.slice(0, -sfx.length)));
  const cells = [];
  const groups = new Map();
  fields.forEach((f) => {
    if (isCollapsed(f.name)) return;
    const m = f.name.match(/^([a-z0-9]+)_(.+)$/i);
    if (m) {
      const [, group] = m;
      if (!groups.has(group)) {
        const cell = { name: group, component: 'group', group: [] };
        groups.set(group, cell);
        cells.push(cell);
      }
      groups.get(group).group.push(f);
      return;
    }
    const collapsed = {};
    COLLAPSE_SUFFIXES.forEach((sfx) => {
      if (names.has(f.name + sfx)) collapsed[sfx] = f.name + sfx;
    });
    cells.push({
      name: f.name, component: f.component, collapsed, field: f,
    });
  });
  return cells;
}

function imageValue(img, base) {
  if (!img) return null;
  return { src: absolute(img.getAttribute('src'), base, { stripQuery: true }), alt: img.getAttribute('alt') || '' };
}

function richHtml(cell) {
  const html = cell.innerHTML
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+data-[a-z-]+="[^"]*"/g, '')
    .trim();
  return html;
}

/** Value of one cell for a given field descriptor. */
function cellValue(cell, desc, base) {
  if (!cell) return null;
  switch (desc.component) {
    case 'reference': {
      const imgs = [...cell.querySelectorAll('img')];
      if (imgs.length) return imageValue(imgs[0], base);
      const a = cell.querySelector('a');
      return a ? { src: absolute(a.getAttribute('href'), base), alt: '' } : (clean(cell.textContent) || null);
    }
    case 'aem-content': {
      const a = cell.querySelector('a');
      if (!a) return clean(cell.textContent) || null;
      const href = absolute(a.getAttribute('href'), base);
      const text = clean(a.textContent);
      // xwalk renders link fields with the path as link text: only keep real labels
      const isPath = text === a.getAttribute('href') || text === href || (href && href.endsWith(text));
      return isPath || !text ? { href } : { href, text };
    }
    case 'richtext':
      return { html: richHtml(cell), text: clean(cell.textContent) };
    case 'boolean':
      return clean(cell.textContent) === 'true';
    case 'multiselect':
      return clean(cell.textContent).split(',').map((s) => s.trim()).filter(Boolean);
    default: {
      const heading = cell.querySelector('h1,h2,h3,h4,h5,h6');
      const text = clean((heading || cell).textContent);
      return text || null;
    }
  }
}

/** Fields object for one row/item of cells. */
function fieldsFromCells(cellEls, descs, base) {
  const out = {};
  descs.forEach((desc, i) => {
    const cell = cellEls[i];
    if (desc.component === 'group') {
      const imgs = cell ? [...cell.querySelectorAll('img')] : [];
      if (desc.group.some((f) => f.component === 'reference')) {
        out[desc.name] = imgs.map((img) => imageValue(img, base));
      } else {
        out[desc.name] = cell ? { html: richHtml(cell), text: clean(cell.textContent) } : null;
      }
      return;
    }
    const value = cellValue(cell, desc, base);
    if (value !== null && value !== '' && !(Array.isArray(value) && !value.length)) out[desc.name] = value;
    if (desc.collapsed?.Type && cell) {
      const h = cell.querySelector('h1,h2,h3,h4,h5,h6');
      if (h) out[desc.collapsed.Type] = h.tagName.toLowerCase();
    }
  });
  return out;
}

/**
 * Item model for one row. Universal Editor may render a leading cell with the item's
 * component id (e.g. "card") — used to pick the model and then dropped.
 * Otherwise the model whose cell count matches the row wins.
 */
function itemModelFor(resolved, cells) {
  const first = clean(cells[0]?.textContent);
  const named = resolved.items.find((it) => it.id === first || it.model.id === first);
  if (named && !cells[0].querySelector('img, a') && cells.length === cellsFor(named.model).length + 1) {
    return { model: named.model, cells: cells.slice(1) };
  }
  const { itemModels } = resolved;
  const model = itemModels.length <= 1 ? itemModels[0]
    : itemModels.find((m) => cellsFor(m).length === cells.length) || itemModels[0];
  return { model, cells };
}

/** Free-form grid (e.g. columns): rows of cells, each cell as default-content nodes. */
function gridRows(block, base) {
  return [...block.children].filter((r) => r.tagName === 'DIV').map((row) => [...row.children].map((cell) => {
    const nodes = [...cell.children];
    if (!nodes.length) return clean(cell.textContent) ? [{ type: 'text', text: clean(cell.textContent) }] : [];
    // eslint-disable-next-line no-use-before-define
    return nodes.map((n) => defaultContentToJson(n, base));
  }));
}

export function blockToJson(block, index, base) {
  const [name, ...options] = [...block.classList];
  const out = { type: 'block', name };
  if (options.length) out.options = options.filter((o) => o !== 'block');
  const resolved = index.resolve(name);
  const rows = [...block.children].filter((r) => r.tagName === 'DIV');
  if (!resolved) {
    // no Universal Editor model (e.g. document-authored block): structured grid
    out.rows = gridRows(block, base);
    return out;
  }
  if (resolved.kind === 'single') {
    const descs = cellsFor(resolved.model);
    out.model = resolved.model.id;
    // single-model blocks render one row (of one cell) per field. When the rendered
    // shape does not follow the model (layout models such as columns, whose fields only
    // configure the grid), keep the free-form content as a grid instead.
    const followsModel = rows.length <= descs.length && rows.every((r) => r.children.length <= 1);
    if (!followsModel) {
      out.rows = gridRows(block, base);
      return out;
    }
    const cells = rows.map((r) => r.firstElementChild || r);
    out.fields = fieldsFromCells(cells, descs, base);
    return out;
  }
  out.items = rows.map((row) => {
    const { model, cells } = itemModelFor(resolved, [...row.children]);
    if (!model) {
      // eslint-disable-next-line no-use-before-define
      const toNodes = (c) => [...c.children].map((n) => defaultContentToJson(n, base));
      return { rows: [cells.map(toNodes)] };
    }
    return { model: model.id, fields: fieldsFromCells(cells, cellsFor(model), base) };
  });
  return out;
}

function readKeyValueBlock(block) {
  const meta = {};
  [...block.children].forEach((row) => {
    const [k, v] = row.children;
    if (!k) return;
    const key = clean(k.textContent).toLowerCase().replace(/\s+/g, '-');
    if (!key) return;
    meta[key] = v ? clean(v.textContent) : '';
  });
  return meta;
}

function defaultContentToJson(el, base) {
  const tag = el.tagName.toLowerCase();
  if (/^h[1-6]$/.test(tag)) {
    return {
      type: 'heading', level: +tag[1], text: clean(el.textContent), id: el.id || undefined,
    };
  }
  const imgs = el.querySelectorAll('img');
  const links = el.querySelectorAll('a');
  const text = clean(el.textContent);
  if (tag === 'p' && imgs.length === 1 && !text) return { type: 'image', ...imageValue(imgs[0], base) };
  if (tag === 'picture') return { type: 'image', ...imageValue(el.querySelector('img'), base) };
  if (tag === 'p' && links.length === 1 && clean(links[0].textContent) === text) {
    return { type: 'link', text, href: absolute(links[0].getAttribute('href'), base) };
  }
  return { type: tag === 'ul' || tag === 'ol' ? 'list' : 'richtext', html: richHtml(el), text };
}

/** Normalise section metadata values the way aem.js does (style is a list). */
function sectionMeta(raw) {
  const meta = { ...raw };
  if (meta.style !== undefined) meta.style = meta.style.split(',').map((s) => s.trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean);
  return meta;
}

function pageMetadata(doc, base) {
  const meta = {};
  const title = doc.querySelector('head > title');
  if (title) meta.title = clean(title.textContent);
  doc.querySelectorAll('head meta[name], head meta[property]').forEach((m) => {
    const key = m.getAttribute('name') || m.getAttribute('property');
    if (!key || /^(viewport|robots-ignore)$/i.test(key)) return;
    meta[key] = m.getAttribute('content');
  });
  const canonical = doc.querySelector('head link[rel="canonical"]');
  if (canonical) meta.canonical = absolute(canonical.getAttribute('href'), base);
  if (meta['og:image']) meta.image = absolute(meta['og:image'], base, { stripQuery: true });
  if (!meta.description && meta['og:description']) meta.description = meta['og:description'];
  // a metadata block in the body (.plain.html) overrides/extends head values
  const block = doc.querySelector('main div.metadata, body > div.metadata, div.metadata');
  if (block) Object.assign(meta, readKeyValueBlock(block));
  return meta;
}

/**
 * Convert a page document to JSON.
 * @param {Document} doc
 * @param {object} opts { url, path, models, definition, filters }
 */
export function pageToJson(doc, opts) {
  const { url, path } = opts;
  const base = url;
  const index = createModelIndex(opts);
  const main = doc.querySelector('main') || doc.body;
  const sectionEls = [...main.children].filter((c) => c.tagName === 'DIV');
  const sections = sectionEls.map((sec, i) => {
    const s = { id: `section-${i + 1}` };
    // xwalk delivery renders section metadata as class (style) + data-* attributes on the
    // section; document-based content keeps a section-metadata block. Support both.
    const classes = [...sec.classList].filter((c) => c !== 'section' && !c.endsWith('-container'));
    if (classes.length) s.style = classes;
    [...sec.attributes].filter((a) => a.name.startsWith('data-') && !/^data-(aue-|section-status|block)/.test(a.name))
      .forEach((a) => { s[a.name.slice(5)] = a.value; });
    const metaBlock = sec.querySelector(':scope > div.section-metadata');
    if (metaBlock) Object.assign(s, sectionMeta(readKeyValueBlock(metaBlock)));
    s.content = [];
    [...sec.children].forEach((child) => {
      if (child.tagName === 'DIV' && child.classList.length && !NOT_BLOCKS.has([...child.classList][0])) {
        s.content.push(blockToJson(child, index, base));
      } else if (child.tagName !== 'DIV') {
        s.content.push(defaultContentToJson(child, base));
      } else if (child.tagName === 'DIV' && !child.classList.length) {
        // wrappers in decorated markup: flatten
        [...child.children].forEach((c) => s.content.push(defaultContentToJson(c, base)));
      }
    });
    return s;
  }).filter((s) => s.content.length || Object.keys(s).length > 2);

  // Section-driven tabs: attach the ids of the sections each tab collects (section metadata "tab").
  sections.forEach((sec) => sec.content.forEach((b) => {
    if (b.type !== 'block' || !b.items || !b.items.every((it) => it.fields && 'panelId' in it.fields)) return;
    b.items.forEach((it) => {
      it.sections = sections.filter((x) => x.tab && x.tab === it.fields.panelId).map((x) => x.id);
    });
  }));

  const seg = path.split('/')[1] || '';
  const lang = /^[a-z]{2}(-[a-z]+)?$/i.test(seg) ? seg : (doc.documentElement?.getAttribute('lang') || '');
  return {
    schema: 'eds-page/1',
    path,
    url,
    locale: lang,
    metadata: pageMetadata(doc, base),
    sections,
  };
}
