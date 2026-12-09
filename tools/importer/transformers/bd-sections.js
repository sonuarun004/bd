/* eslint-disable */
/* global WebImporter */

/**
 * BD (www.bd.com) section transformer.
 *
 * beforeTransform: insert <hr> section breaks before every non-first section
 * (while parser targets still exist) and mark the breaks of sections that
 * need Section Metadata.
 * afterTransform: insert a Section Metadata block (style + tab) after each
 * marker, then drop the temporary markers.
 *
 * The `tab` field (models/_section.json) places a section inside the
 * tabs-sections panel with that id. Values come from
 * migration-work/authoring-analysis.json sections[].sectionMetadata.tab.
 */

const MARKER_ATTR = 'data-excat-section-id';
const FIRST_ATTR = 'data-excat-section-first';

const SECTION_TABS = {
  's3-our-company': 'aboutbd',
  's4-ethics': 'aboutbd',
  's5-values': 'aboutbd',
  's6-history': 'aboutbd',
  's7-honors': 'aboutbd',
  's8-segments': 'segments',
  's9-leadership': 'leadership',
  's10-board': 'boardofdirectors',
};

function findSectionElement(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (const sel of selectors) {
    if (!sel) continue;
    try {
      const el = root.querySelector(sel);
      if (el) return el;
    } catch (e) {
      // invalid selector for this DOM engine; try the next one
    }
  }
  return null;
}

function getTab(section, el) {
  if (SECTION_TABS[section.id]) return SECTION_TABS[section.id];
  const panel = el && el.closest ? el.closest('div.cmp-tabs__tabpanel[id]') : null;
  return panel ? panel.id : null;
}

function getMetadataCells(section) {
  const cells = {};
  if (section.style) cells.style = section.style;
  if (section.tab) cells.tab = section.tab;
  return Object.keys(cells).length ? cells : null;
}

export default function transform(hookName, element, payload) {
  const template = payload && payload.template;
  const sections = template && template.sections;
  if (!sections || sections.length < 2) return;
  const document = element.ownerDocument || payload.document;

  if (hookName === 'beforeTransform') {
    // Resolve elements first, then insert breaks in reverse order.
    const resolved = sections.map((section) => {
      const el = findSectionElement(element, section);
      return { section, el, tab: getTab(section, el) };
    });

    for (let i = resolved.length - 1; i >= 0; i -= 1) {
      const { section, el, tab } = resolved[i];
      if (!el || !el.parentNode) continue;
      const needsMeta = !!(section.style || tab);
      if (i === 0 && !needsMeta) continue;

      const hr = document.createElement('hr');
      if (needsMeta) {
        hr.setAttribute(MARKER_ATTR, section.id);
        if (tab) hr.setAttribute('data-excat-section-tab', tab);
      }
      if (i === 0) hr.setAttribute(FIRST_ATTR, 'true');
      el.parentNode.insertBefore(hr, el);
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const marker = element.querySelector(`hr[${MARKER_ATTR}="${section.id}"]`);
      if (!marker) continue;

      const tab = marker.getAttribute('data-excat-section-tab') || SECTION_TABS[section.id] || null;
      const cells = getMetadataCells({ style: section.style, tab });
      if (cells) {
        const meta = WebImporter.Blocks.createBlock(document, {
          name: 'Section Metadata',
          cells,
        });
        marker.after(meta);
      }

      marker.removeAttribute(MARKER_ATTR);
      marker.removeAttribute('data-excat-section-tab');
      if (marker.hasAttribute(FIRST_ATTR)) {
        // first section must not open with an empty section
        marker.remove();
      }
    }
  }
}
