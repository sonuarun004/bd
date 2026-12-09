import { toClassName } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * tabs-sections: section-driven tabs.
 *
 * Each authored row is one tab: label | panelId. Every section that follows this
 * block's section and has section metadata `tab` equal to a panelId is moved into
 * that tab's panel at render time. Panels are rendered in a sibling container
 * right after the block (inside the same section), so a Universal Editor
 * re-render of the block itself never discards the moved sections, and no block
 * is ever nested inside a block cell.
 *
 * @param {Element} block
 */
export default function decorate(block) {
  const section = block.closest('.section');
  const main = block.closest('main') || document.body;

  const tabs = [...block.children].map((row, index) => {
    const [labelCell, idCell] = row.children;
    const label = (labelCell?.textContent || '').trim() || `Tab ${index + 1}`;
    const panelId = toClassName((idCell?.textContent || '').trim() || label);
    return { row, label, panelId };
  }).filter(({ panelId }) => panelId);

  if (!tabs.length) return;

  // Reuse sections from a previous render (UE re-decoration) and remove its container.
  const previous = section?.querySelector(':scope > .tabs-sections-panels');
  const candidates = [...main.querySelectorAll('.section[data-tab]')].filter((candidate) => {
    if (!section || candidate === section) return false;
    if (previous && previous.contains(candidate)) return true;
    // eslint-disable-next-line no-bitwise
    return !!(section.compareDocumentPosition(candidate) & Node.DOCUMENT_POSITION_FOLLOWING)
      && !candidate.closest('.tabs-sections-panels');
  });

  const uid = `tabs-sections-${Math.random().toString(36).slice(2, 8)}`;
  const tablist = document.createElement('div');
  tablist.className = 'tabs-sections-list';
  tablist.id = `${uid}-list`;
  tablist.setAttribute('role', 'tablist');

  // Mobile: the tab bar collapses into a dropdown showing the active tab.
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'tabs-sections-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', tablist.id);
  const toggleLabel = document.createElement('span');
  toggleLabel.className = 'tabs-sections-toggle-label';
  toggleLabel.textContent = tabs[0].label;
  toggle.append(toggleLabel);

  const setOpen = (open) => {
    block.classList.toggle('tabs-sections-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  toggle.addEventListener('click', () => setOpen(!block.classList.contains('tabs-sections-open')));

  const panels = document.createElement('div');
  panels.className = 'tabs-sections-panels';

  const buttons = [];
  const panelEls = [];

  tabs.forEach(({ row, label, panelId }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tabs-sections-tab';
    button.id = `${uid}-tab-${panelId}`;
    button.textContent = label;
    button.dataset.panelId = panelId;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', `${uid}-panel-${panelId}`);
    button.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
    button.tabIndex = index === 0 ? 0 : -1;
    moveInstrumentation(row, button);
    tablist.append(button);
    buttons.push(button);

    const panel = document.createElement('div');
    panel.className = 'tabs-sections-panel';
    panel.id = `${uid}-panel-${panelId}`;
    panel.dataset.panelId = panelId;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    panel.tabIndex = 0;
    if (index !== 0) panel.hidden = true;
    candidates
      .filter((candidate) => toClassName(candidate.dataset.tab) === panelId)
      .forEach((candidate) => panel.append(candidate));
    panels.append(panel);
    panelEls.push(panel);
  });

  const activate = (index, focus = false) => {
    buttons.forEach((button, i) => {
      const selected = i === index;
      button.setAttribute('aria-selected', selected ? 'true' : 'false');
      button.tabIndex = selected ? 0 : -1;
      panelEls[i].hidden = !selected;
    });
    toggleLabel.textContent = tabs[index].label;
    if (focus) buttons[index].focus();
  };

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      activate(index);
      setOpen(false);
    });
    button.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = (index + 1) % buttons.length;
      else if (e.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = buttons.length - 1;
      if (next !== null) {
        e.preventDefault();
        activate(next, true);
      }
    });
  });

  block.replaceChildren(toggle, tablist);
  if (previous) previous.remove();
  (block.closest('.tabs-sections-wrapper') || block).after(panels);

  // Deep link: #<panelId> selects the matching tab.
  const selectFromHash = () => {
    const hash = toClassName(decodeURIComponent(window.location.hash.slice(1)));
    const index = tabs.findIndex(({ panelId }) => panelId === hash);
    if (index >= 0) activate(index);
  };
  selectFromHash();
  window.addEventListener('hashchange', selectFromHash);
}
