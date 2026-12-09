/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-profile. Base: cards.
 * Source: https://www.bd.com/en-us/about-bd
 * Selector: .bd-content-card-list (two instances: leadership, board of directors)
 * Model: container of cards-profile-item
 *   (image: reference +imageAlt, title: text, link: aem-content, role: text).
 * One row per person: [image, title (name), link (detail page URL), role].
 */
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

export default function parse(element, { document }) {
  const cards = Array.from(element.querySelectorAll('li.bd-content-card-list__card'));

  const cells = [];
  cards.forEach((card) => {
    const img = card.querySelector('.bd-content-card-list__img img, img');
    const anchor = card.querySelector('.bd-content-card-list__heading a[href], a.bd-content-card-list__learnmore-product');
    const headingEl = card.querySelector('.bd-content-card-list__heading');
    const roleEl = card.querySelector('.bd-content-card-list__description');

    const name = clean((anchor || headingEl)?.textContent);
    const href = anchor ? anchor.getAttribute('href') : '';
    const role = clean(roleEl?.textContent);

    const imageFrag = document.createDocumentFragment();
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const titleFrag = document.createDocumentFragment();
    if (name) {
      titleFrag.appendChild(document.createComment(' field:title '));
      titleFrag.appendChild(document.createTextNode(name));
    }

    const linkFrag = document.createDocumentFragment();
    if (href) {
      const a = document.createElement('a');
      a.setAttribute('href', href);
      // aem-content field: md2jcr keeps only the href; use the visible name
      // as link text so the cell carries source text rather than a raw URL.
      a.textContent = name || href;
      linkFrag.appendChild(document.createComment(' field:link '));
      linkFrag.appendChild(a);
    }

    const roleFrag = document.createDocumentFragment();
    if (role) {
      roleFrag.appendChild(document.createComment(' field:role '));
      roleFrag.appendChild(document.createTextNode(role));
    }

    cells.push([imageFrag, titleFrag, linkFrag, roleFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-profile', cells });
  element.replaceWith(block);
}
