import { createPicture, isDmUrl } from '../../scripts/dm-images.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

// source shows 20 cards per page (data-no-of-cards="20")
const PAGE_SIZE = 20;

const isEmpty = (cell) => !cell.textContent.trim() && !cell.querySelector('picture, img');

/**
 * Returns the anchor when the cell holds nothing but a single link (the `link` field).
 * @param {Element} cell
 */
function linkOnly(cell) {
  const links = cell.querySelectorAll('a[href]');
  if (links.length !== 1 || cell.querySelector('h1, h2, h3, h4, h5, h6')) return null;
  return cell.textContent.trim() === links[0].textContent.trim() ? links[0] : null;
}

/**
 * Builds one profile card from a row: image | title | link | role.
 * Also accepts a legacy row: image | rich text (linked heading + role).
 * @param {Element} row
 */
function buildCard(row) {
  const li = document.createElement('li');
  li.className = 'cards-profile-card';
  moveInstrumentation(row, li);

  const cells = [...row.children];
  const imageCell = cells.find((cell) => cell.querySelector('picture') && !cell.textContent.trim());
  const textCells = cells.filter((cell) => cell !== imageCell && !isEmpty(cell));
  const linkCell = textCells.find((cell) => linkOnly(cell));
  const [titleCell, ...rest] = textCells.filter((cell) => cell !== linkCell);

  if (imageCell) {
    imageCell.className = 'cards-profile-card-image';
    li.append(imageCell);
  }

  const body = document.createElement('div');
  body.className = 'cards-profile-card-body';

  if (titleCell) {
    titleCell.classList.add('cards-profile-card-title');
    const href = linkCell ? linkOnly(linkCell).getAttribute('href') : null;
    if (!titleCell.querySelector('h1, h2, h3, h4, h5, h6')) {
      const heading = document.createElement('h3');
      const content = titleCell.querySelector('p') || titleCell;
      heading.append(...content.childNodes);
      if (content !== titleCell) content.remove();
      titleCell.prepend(heading);
    }
    const heading = titleCell.querySelector('h1, h2, h3, h4, h5, h6');
    if (href && !heading.querySelector('a')) {
      const a = document.createElement('a');
      a.href = href;
      a.append(...heading.childNodes);
      heading.append(a);
    }
    // a linked name is a text link, not a button
    titleCell.querySelectorAll('a').forEach((a) => {
      a.classList.remove('button', 'primary', 'secondary');
      a.closest('.button-container')?.classList.remove('button-container');
    });
    body.append(titleCell);
  }

  rest.forEach((cell) => {
    cell.classList.add('cards-profile-card-role');
    body.append(cell);
  });

  if (linkCell) linkCell.remove();
  li.append(body);
  return li;
}

/**
 * cards-profile: grid of headshots with linked name and job title.
 * Shows PAGE_SIZE cards and reveals more with a Load More button (not authored).
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => ul.append(buildCard(row)));

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if ((url.origin !== window.location.origin && !isDmUrl(img.src)) || /\.svg$/i.test(url.pathname)) return;
    const picture = createPicture(img.src, img.alt, false, [{ width: '500' }]);
    moveInstrumentation(img, picture.querySelector('img'));
    img.closest('picture').replaceWith(picture);
  });

  block.replaceChildren(ul);

  const cards = [...ul.children];
  // Universal Editor instruments the page with data-aue-*: keep every card editable there
  const inEditor = !!block.closest('[data-aue-resource]');
  if (cards.length <= PAGE_SIZE || inEditor) return;

  let visible = PAGE_SIZE;
  const render = () => {
    cards.forEach((card, i) => { card.hidden = i >= visible; });
  };

  const actions = document.createElement('div');
  actions.className = 'cards-profile-actions';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cards-profile-load-more';
  button.textContent = 'Load More';
  if (!ul.id) ul.id = `cards-profile-${Math.random().toString(36).slice(2, 8)}`;
  button.setAttribute('aria-controls', ul.id);
  actions.append(button);
  block.append(actions);

  button.addEventListener('click', () => {
    const firstNew = cards[visible];
    visible += PAGE_SIZE;
    render();
    firstNew?.querySelector('a')?.focus();
    if (visible >= cards.length) actions.remove();
  });

  render();
}
