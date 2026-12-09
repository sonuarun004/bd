/* eslint-disable */
/* global WebImporter */

/**
 * Parser for accordion-timeline. Base: accordion.
 * Source: https://www.bd.com/en-us/about-bd
 * Selector: .bd-accordian-faq
 * Model: container of accordion-timeline-item (title: text, text: richtext).
 * One row per decade: [title, text]. Text holds the year paragraphs and
 * timeline images in source document order (image src restored by bd-cleanup).
 */
const isEmptyText = (el) => !el.textContent.replace(/\u00a0/g, ' ').trim();

// Defensive copy of bd-cleanup's lazy-image restore: AEM core images carry a
// data:image/gif placeholder in src and the real asset on the wrapper.
function restoreSrc(img) {
  const src = img.getAttribute('src') || '';
  if (src && !/^(data:image\/|blob:)/i.test(src)) return;
  const holder = img.closest('[data-asset], [data-cmp-src]');
  if (!holder) return;
  let real = holder.getAttribute('data-asset');
  if (!real) {
    const cmpSrc = holder.getAttribute('data-cmp-src');
    if (cmpSrc) real = cmpSrc.replace('{width}', '1200');
  }
  if (!real) return;
  if (real.startsWith('/')) real = `https://www.bd.com${real}`;
  img.setAttribute('src', real);
}

export default function parse(element, { document }) {
  const items = Array.from(element.querySelectorAll('.cmp-accordion__item'));

  const cells = [];
  items.forEach((item) => {
    const titleEl = item.querySelector('.cmp-accordion__title') || item.querySelector('.cmp-accordion__button');
    const panel = item.querySelector('.cmp-accordion__panel');
    const title = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : '';
    if (!title) return;

    const titleFrag = document.createDocumentFragment();
    titleFrag.appendChild(document.createComment(' field:title '));
    titleFrag.appendChild(document.createTextNode(title));

    // Rich text cannot hold images in Universal Editor, so text and images are
    // separate fields: text (year entries) and media (grouped media_image1..3).
    const textFrag = document.createDocumentFragment();
    const mediaFrag = document.createDocumentFragment();
    if (panel) {
      const nodes = Array.from(panel.querySelectorAll('.cmp-text p, .cmp-text ul, .cmp-text ol, img'))
        // keep top-level matches only (e.g. drop <p> inside <li>)
        .filter((el) => !el.parentElement.closest('.cmp-text ul, .cmp-text ol, .cmp-text p'))
        .filter((el) => el.tagName === 'IMG' || !isEmptyText(el));
      const texts = nodes.filter((node) => node.tagName !== 'IMG');
      const images = nodes.filter((node) => node.tagName === 'IMG').slice(0, 3);
      if (texts.length) {
        textFrag.appendChild(document.createComment(' field:text '));
        texts.forEach((node) => {
          node.querySelectorAll('img, picture').forEach((img) => img.remove());
          textFrag.appendChild(node);
        });
      }
      images.forEach((img, i) => {
        restoreSrc(img);
        mediaFrag.appendChild(document.createComment(` field:media_image${i + 1} `));
        const p = document.createElement('p');
        p.appendChild(img);
        mediaFrag.appendChild(p);
      });
    }

    cells.push([titleFrag, textFrag, mediaFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'accordion-timeline', cells });
  element.replaceWith(block);
}
