import { createPicture, isDmUrl } from '../../scripts/dm-images.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Optimizes a same-origin, non-SVG image. External (not yet uploaded) and SVG
 * images keep their authored picture.
 * @param {HTMLImageElement} img
 */
function optimizeImage(img) {
  const url = new URL(img.src, window.location.href);
  if ((url.origin !== window.location.origin && !isDmUrl(img.src)) || /\.svg$/i.test(url.pathname)) return;
  const picture = createPicture(img.src, img.alt, true, [
    { media: '(min-width: 900px)', width: '1600' },
    { width: '900' },
  ]);
  moveInstrumentation(img, picture.querySelector('img'));
  img.closest('picture').replaceWith(picture);
}

/**
 * hero-split: text panel (title) beside a photo.
 * Rows (any order, each optional): image | title.
 * @param {Element} block
 */
export default function decorate(block) {
  const media = document.createElement('div');
  media.className = 'hero-split-media';
  const content = document.createElement('div');
  content.className = 'hero-split-content';

  [...block.children].forEach((row) => {
    // keep each cell element: in Universal Editor it carries the field instrumentation
    [...row.children].forEach((cell) => {
      const isMedia = cell.querySelector('picture') && !cell.textContent.trim();
      if (!isMedia && !cell.textContent.trim() && !cell.children.length) return;
      (isMedia ? media : content).append(cell);
    });
  });

  media.querySelectorAll('picture > img').forEach(optimizeImage);

  block.replaceChildren(content);
  if (media.children.length) block.append(media);
  else block.classList.add('hero-split-no-media');
}
