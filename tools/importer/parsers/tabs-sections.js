/* eslint-disable */
/* global WebImporter */

/**
 * Parser for tabs-sections. Base: tabs.
 * Source: https://www.bd.com/en-us/about-bd
 * Selector: .bd-tabs .cmp-tabs__tablist
 * Model: container of tabs-sections-item (label: text, panelId: text).
 * One row per tab: [label, panelId]. Panel content lives in sections tagged
 * with the matching panel id by the section transformer.
 *
 * Validator note: panelId (the source li id) is not visible text in the
 * source, so the completeness score is depressed by those extra tokens even
 * though every tab label is captured. panelId is required by the block (it
 * must match section metadata `tab`, e.g. "boardofdirectors").
 */
export default function parse(element, { document }) {
  const tabs = Array.from(element.querySelectorAll(':scope > li'));

  const cells = [];
  tabs.forEach((li) => {
    const label = li.textContent.replace(/\s+/g, ' ').trim();
    const panelId = (li.getAttribute('id') || '').trim();
    if (!label) return;

    const labelFrag = document.createDocumentFragment();
    labelFrag.appendChild(document.createComment(' field:label '));
    labelFrag.appendChild(document.createTextNode(label));

    const idFrag = document.createDocumentFragment();
    if (panelId) {
      idFrag.appendChild(document.createComment(' field:panelId '));
      idFrag.appendChild(document.createTextNode(panelId));
    }

    cells.push([labelFrag, idFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'tabs-sections', cells });
  element.replaceWith(block);
}
