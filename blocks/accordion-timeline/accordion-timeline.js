import { createPicture, isDmUrl } from '../../scripts/dm-images.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * accordion-timeline: collapsible timeline periods.
 * Each row: title | text (rich text timeline entries) | media (up to 3 images).
 * @param {Element} block
 */
export default function decorate(block) {
  [...block.children].forEach((row) => {
    const [titleCell, textCell, mediaCell] = row.children;

    const summary = document.createElement('summary');
    summary.className = 'accordion-timeline-item-title';
    if (titleCell) {
      moveInstrumentation(titleCell, summary);
      const heading = titleCell.querySelector('h1, h2, h3, h4, h5, h6');
      summary.append(...(heading ? heading.childNodes : titleCell.childNodes));
    }

    const body = document.createElement('div');
    body.className = 'accordion-timeline-item-body';
    if (textCell) {
      moveInstrumentation(textCell, body);
      body.append(...textCell.childNodes);
    }
    if (mediaCell && mediaCell.querySelector('picture, img')) {
      const media = document.createElement('div');
      media.className = 'accordion-timeline-item-media';
      moveInstrumentation(mediaCell, media);
      media.append(...mediaCell.childNodes);
      body.append(media);
    }

    const details = document.createElement('details');
    details.className = 'accordion-timeline-item';
    moveInstrumentation(row, details);
    details.append(summary, body);
    row.replaceWith(details);
  });

  block.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if ((url.origin !== window.location.origin && !isDmUrl(img.src)) || /\.svg$/i.test(url.pathname)) return;
    const picture = createPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, picture.querySelector('img'));
    img.closest('picture').replaceWith(picture);
  });
}
