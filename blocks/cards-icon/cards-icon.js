import { createPicture, isDmUrl } from '../../scripts/dm-images.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * cards-icon: tiles with a small icon and a short text.
 * Each row: image | text.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-icon-card';
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((cell) => {
      const imageOnly = cell.querySelector('picture') && !cell.textContent.trim();
      cell.className = imageOnly ? 'cards-icon-card-image' : 'cards-icon-card-body';
      if (!imageOnly && !cell.textContent.trim() && !cell.children.length) cell.remove();
    });
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if ((url.origin !== window.location.origin && !isDmUrl(img.src)) || /\.svg$/i.test(url.pathname)) return;
    const picture = createPicture(img.src, img.alt, false, [{ width: '160' }]);
    moveInstrumentation(img, picture.querySelector('img'));
    img.closest('picture').replaceWith(picture);
  });

  block.replaceChildren(ul);
}
