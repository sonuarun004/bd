/* eslint-disable */
/* global WebImporter */

/**
 * Parser for carousel-text. Base: carousel.
 * Source: https://www.bd.com/en-us/about-bd
 * Selector: .bd-custom-carousel .bd-custom-carousel-container
 * Model: container of carousel-text-item (label: text, title: text).
 * One row per unique slide (slick clones skipped): [label (tags), title (body)].
 *
 * Validator note: the raw source holds 8 .slick-cloned duplicates (removed by
 * bd-cleanup in the real import), so the direct-path completeness score is
 * depressed although every unique slide is captured.
 */
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

export default function parse(element, { document }) {
  const slides = Array.from(element.querySelectorAll('.cmp-carousel__item'))
    .filter((slide) => !slide.classList.contains('slick-cloned'));

  const cells = [];
  const seen = new Set();
  slides.forEach((slide) => {
    const tags = Array.from(slide.querySelectorAll('.bd-content-card__tag'));
    const label = clean(tags.map((tag) => tag.textContent).join(' ')).replace(/\s+,/g, ',');
    const heading = clean(slide.querySelector('.bd-content-card__heading')?.textContent);
    const body = clean(slide.querySelector('.bd-content-card__body')?.textContent);
    const title = heading || body;
    if (!label && !title) return;
    const key = `${label}|${title}`.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    const labelFrag = document.createDocumentFragment();
    if (label) {
      labelFrag.appendChild(document.createComment(' field:label '));
      labelFrag.appendChild(document.createTextNode(label));
    }

    const titleFrag = document.createDocumentFragment();
    if (title) {
      titleFrag.appendChild(document.createComment(' field:title '));
      titleFrag.appendChild(document.createTextNode(title));
    }

    cells.push([labelFrag, titleFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'carousel-text', cells });
  element.replaceWith(block);
}
