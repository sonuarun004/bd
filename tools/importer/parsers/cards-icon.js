/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-icon. Base: cards.
 * Source: https://www.bd.com/en-us/about-bd
 * Selector: .bd-values-mission-list .bd-value-list__list-container
 * Model: container of cards-icon-item (image: reference +imageAlt, text: richtext).
 * One row per card: [image, text (value statement)].
 */
export default function parse(element, { document }) {
  const cards = Array.from(element.querySelectorAll('.bd-value-list__card-container'));

  const cells = [];
  cards.forEach((card) => {
    const img = card.querySelector('img');
    const desc = card.querySelector('.bd-value-list__description');

    const imageFrag = document.createDocumentFragment();
    if (img) {
      // html2md turns any <img> whose src ends in ".svg" into a :name: icon
      // token, which would drop the asset from the image reference field.
      // A query string keeps it an image while the URL still resolves.
      const src = img.getAttribute('src') || '';
      if (/\.svg$/i.test(src)) img.setAttribute('src', `${src}?fmt=svg`);
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const textFrag = document.createDocumentFragment();
    const text = desc ? desc.textContent.replace(/\s+/g, ' ').trim() : '';
    if (text) {
      const p = document.createElement('p');
      p.textContent = text;
      textFrag.appendChild(document.createComment(' field:text '));
      textFrag.appendChild(p);
    }

    cells.push([imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-icon', cells });
  element.replaceWith(block);
}
