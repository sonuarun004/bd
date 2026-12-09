import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * carousel-text: text-only slides (label + title), several visible per view,
 * with previous/next buttons and slide indicators.
 * Each row: label | title. Empty cells are ignored.
 * @param {Element} block
 */
export default function decorate(block) {
  const track = document.createElement('ul');
  track.className = 'carousel-text-slides';
  track.setAttribute('tabindex', '0');
  track.setAttribute('aria-label', 'Slides');

  const rows = [...block.children];
  rows.forEach((row, index) => {
    const slide = document.createElement('li');
    slide.className = 'carousel-text-slide';
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'slide');
    slide.setAttribute('aria-label', `${index + 1} of ${rows.length}`);
    moveInstrumentation(row, slide);

    const cells = [...row.children]
      .filter((cell) => cell.textContent.trim() || cell.children.length);
    cells.forEach((cell, i) => {
      if (cells.length > 1) {
        cell.className = i === 0 ? 'carousel-text-slide-label' : 'carousel-text-slide-title';
      } else {
        cell.className = 'carousel-text-slide-body';
      }
      slide.append(cell);
    });
    track.append(slide);
  });

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  block.replaceChildren(track);

  const slides = [...track.children];
  if (slides.length < 2) return;

  const nav = document.createElement('div');
  nav.className = 'carousel-text-nav';

  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'carousel-text-prev';
  prev.setAttribute('aria-label', 'Previous slide');

  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'carousel-text-next';
  next.setAttribute('aria-label', 'Next slide');

  const dots = document.createElement('ol');
  dots.className = 'carousel-text-indicators';

  nav.append(prev, dots, next);
  block.prepend(nav);

  // slides visible per view, derived from the rendered layout
  const perView = () => {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const width = slides[0].getBoundingClientRect().width + gap;
    return width > 0 ? Math.max(1, Math.round((track.clientWidth + gap) / width)) : 1;
  };

  const currentIndex = () => {
    const { scrollLeft } = track;
    let closest = 0;
    slides.forEach((slide, i) => {
      if (Math.abs(slide.offsetLeft - track.offsetLeft - scrollLeft)
        < Math.abs(slides[closest].offsetLeft - track.offsetLeft - scrollLeft)) closest = i;
    });
    return closest;
  };

  const lastIndex = () => {
    const max = track.scrollWidth - track.clientWidth;
    const idx = slides.findIndex((slide) => slide.offsetLeft - track.offsetLeft >= max - 1);
    return idx < 0 ? slides.length - 1 : idx;
  };

  const goTo = (index) => {
    const clamped = Math.max(0, Math.min(index, lastIndex()));
    track.scrollTo({ left: slides[clamped].offsetLeft - track.offsetLeft, behavior: 'smooth' });
  };

  // one indicator per page of slides (rebuilt when the per-view count changes)
  let dotButtons = [];
  let pageSize = 0;
  const buildDots = () => {
    const size = perView();
    if (size === pageSize) return;
    pageSize = size;
    const pages = Math.ceil(slides.length / size);
    dots.replaceChildren();
    dotButtons = Array.from({ length: pages }, (_, index) => {
      const li = document.createElement('li');
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Show page ${index + 1} of ${pages}`);
      dot.addEventListener('click', () => goTo(index * pageSize));
      li.append(dot);
      dots.append(li);
      return dot;
    });
  };

  const update = () => {
    buildDots();
    const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 1;
    const active = atEnd ? dotButtons.length - 1 : Math.floor(currentIndex() / pageSize);
    dotButtons.forEach((dot, i) => {
      if (i === active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    prev.disabled = track.scrollLeft <= 0;
    next.disabled = atEnd;
    // hide navigation when every slide already fits
    nav.hidden = track.scrollWidth <= track.clientWidth + 1;
  };

  prev.addEventListener('click', () => goTo(currentIndex() - pageSize));
  next.addEventListener('click', () => goTo(currentIndex() + pageSize));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
  });

  let ticking = false;
  track.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => { update(); ticking = false; });
  }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(update).observe(track);
  update();
}
