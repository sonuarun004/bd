import { createPicture, isDmUrl } from '../../scripts/dm-images.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * cards-alternating: full-width horizontal cards whose image alternates
 * left/right. Each row: image | title | text. A legacy two-cell row
 * (image | rich text with heading) is also supported.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-alternating-card';
    moveInstrumentation(row, li);

    const media = document.createElement('div');
    media.className = 'cards-alternating-card-image';
    const body = document.createElement('div');
    body.className = 'cards-alternating-card-body';

    [...row.children].forEach((cell) => {
      const imageOnly = cell.querySelector('picture') && !cell.textContent.trim();
      // keep each cell element: in Universal Editor it carries the field instrumentation
      if (imageOnly) {
        media.append(cell);
      } else if (cell.textContent.trim() || cell.children.length) {
        body.append(cell);
      }
    });

    if (media.children.length) li.append(media);
    else li.classList.add('cards-alternating-card-no-image');
    li.append(body);
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if ((url.origin !== window.location.origin && !isDmUrl(img.src)) || /\.svg$/i.test(url.pathname)) return;
    const picture = createPicture(img.src, img.alt, false, [
      { media: '(min-width: 900px)', width: '900' },
      { width: '750' },
    ]);
    moveInstrumentation(img, picture.querySelector('img'));
    img.closest('picture').replaceWith(picture);
  });

  block.replaceChildren(ul);
}
