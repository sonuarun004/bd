/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-split. Base: hero.
 * Source: https://www.bd.com/en-us/about-bd
 * Selector: .bd-spotlight-new
 * Model (simple block): image (reference, +imageAlt), title (text, +titleType).
 * Rows: [image], [title H1].
 */
export default function parse(element, { document }) {
  const img = element.querySelector('.bd-spotlight__image-box img, .bd-spotlight__container-right img');
  const heading = element.querySelector('.bd-spotlight-heading-html h1') || element.querySelector('h1, h2');

  const cells = [];

  const imageFrag = document.createDocumentFragment();
  if (img) {
    imageFrag.appendChild(document.createComment(' field:image '));
    imageFrag.appendChild(img);
  }
  cells.push([imageFrag]);

  const titleFrag = document.createDocumentFragment();
  if (heading) {
    const h1 = document.createElement('h1');
    h1.textContent = heading.textContent.replace(/\s+/g, ' ').trim();
    titleFrag.appendChild(document.createComment(' field:title '));
    titleFrag.appendChild(h1);
  }
  cells.push([titleFrag]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-split', cells });
  element.replaceWith(block);
}
