/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-alternating. Base: cards.
 * Source: https://www.bd.com/en-us/about-bd
 * Selector: div.cmp-tabs__tabpanel#segments .cmp-container-responsive > div:has(> .consolidated-image-card)
 * Model: container of cards-alternating-item
 *   (image: reference +imageAlt, title: text +titleType, text: richtext).
 * One row per card: [image, title (H3), text (description, "BUSINESS UNITS" label, list)].
 */
const isEmptyText = (el) => !el.textContent.replace(/\u00a0/g, ' ').trim();

export default function parse(element, { document }) {
  const cards = Array.from(element.querySelectorAll(':scope > .consolidated-image-card'));

  const cells = [];
  cards.forEach((card) => {
    const img = card.querySelector('img.bd-image-card__image, img');
    const headingEl = card.querySelector('.bd-image-card__heading');
    const details = card.querySelector('.bd-image-card__details');

    const imageFrag = document.createDocumentFragment();
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const titleFrag = document.createDocumentFragment();
    const title = headingEl ? headingEl.textContent.replace(/\s+/g, ' ').trim() : '';
    if (title) {
      const h3 = document.createElement('h3');
      h3.textContent = title;
      titleFrag.appendChild(document.createComment(' field:title '));
      titleFrag.appendChild(h3);
    }

    const textFrag = document.createDocumentFragment();
    if (details) {
      const nodes = Array.from(details.children).filter((el) => !isEmptyText(el));
      if (nodes.length) {
        textFrag.appendChild(document.createComment(' field:text '));
        nodes.forEach((node) => textFrag.appendChild(node));
      }
    }

    cells.push([imageFrag, titleFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-alternating', cells });
  element.replaceWith(block);
}
