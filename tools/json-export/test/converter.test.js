import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseHTML } from 'linkedom';
import { pageToJson, cellsFor } from '../src/converter.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = (f) => JSON.parse(readFileSync(join(root, f), 'utf8'));
const models = { models: read('component-models.json'), definition: read('component-definition.json'), filters: read('component-filters.json') };

const page = (main) => parseHTML(`<html><head><title>T</title></head><body><main>${main}</main></body></html>`).document;

test('collapses imageAlt/titleType and groups media_ fields into cells', () => {
  const byId = (id) => models.models.find((m) => m.id === id);
  assert.deepEqual(cellsFor(byId('hero-split')).map((c) => c.name), ['image', 'title']);
  assert.deepEqual(cellsFor(byId('accordion-timeline-item')).map((c) => c.name), ['title', 'text', 'media']);
  assert.deepEqual(cellsFor(byId('cards-profile-item')).map((c) => c.name), ['image', 'title', 'link', 'role']);
});

test('xwalk-delivered markup maps to named fields, section metadata and tab panels', () => {
  const doc = page(`
    <div><div class="hero-split"><div><div><picture><img src="./media_1.png?width=750" alt="Hero"></picture></div></div><div><div><h1>Title</h1></div></div></div></div>
    <div><div class="tabs-sections"><div><div>About</div><div>about</div></div></div></div>
    <div class="split" data-tab="about"><h2>Heading</h2><p>Copy</p></div>
    <div data-tab="about"><div class="cards-profile"><div><div><picture><img src="./p.png" alt="P"></picture></div><div>Jane</div><div><a href="/en-us/jane">/en-us/jane</a></div><div>CEO</div></div></div></div>`);
  const json = pageToJson(doc, { url: 'https://example.aem.live/en-us/x', path: '/en-us/x', ...models });
  const [hero, tabs, split, profiles] = json.sections;
  assert.equal(json.locale, 'en-us');
  assert.deepEqual(hero.content[0].fields, { image: { src: 'https://example.aem.live/en-us/media_1.png', alt: 'Hero' }, title: 'Title', titleType: 'h1' });
  assert.deepEqual(tabs.content[0].items[0].sections, [split.id, profiles.id]);
  assert.deepEqual(split.style, ['split']);
  assert.equal(split.tab, 'about');
  assert.deepEqual(profiles.content[0].items[0].fields, {
    image: { src: 'https://example.aem.live/en-us/p.png', alt: 'P' }, title: 'Jane', link: { href: 'https://example.aem.live/en-us/jane' }, role: 'CEO',
  });
});

test('imported .plain.html (section-metadata blocks) converts the About BD page', () => {
  // snapshot of content/en-us/about-bd.plain.html (content is not in the repository)
  const html = readFileSync(join(root, 'tools/json-export/test/fixtures/about-bd.plain.html'), 'utf8');
  const json = pageToJson(page(html), { url: 'https://example.aem.live/en-us/about-bd', path: '/en-us/about-bd', ...models });
  const blocks = json.sections.flatMap((s) => s.content).filter((c) => c.type === 'block').map((b) => b.name);
  assert.deepEqual(blocks, ['hero-split', 'tabs-sections', 'cards-icon', 'accordion-timeline', 'carousel-text', 'cards-alternating', 'cards-profile', 'cards-profile']);
  const tabs = json.sections[1].content[0].items;
  assert.equal(tabs.length, 4);
  assert.ok(tabs.every((t) => t.sections.length > 0));
  assert.equal(json.metadata.title, 'Our Company | BD');
});

test('leading item-type cell selects the item model; model-less blocks become grids', () => {
  const extra = {
    models: [...models.models, {
      id: 'card',
      fields: [{ component: 'reference', name: 'image' }, { component: 'richtext', name: 'text' }],
    }],
    definition: {
      groups: [...models.definition.groups, {
        components: [
          { id: 'cards', plugins: { xwalk: { page: { template: { filter: 'cards' } } } } },
          { id: 'card', plugins: { xwalk: { page: { template: { model: 'card' } } } } },
        ],
      }],
    },
    filters: [...models.filters, { id: 'cards', components: ['card'] }],
  };
  const doc = page(`<div>
    <div class="cards"><div><div>card</div><div><picture><img src="/c.jpg" alt=""></picture></div><div><p>Fast</p></div></div></div>
    <div class="columns"><div><div><p>Left</p></div><div><p><a href="/x">Go</a></p></div></div></div></div>`);
  const json = pageToJson(doc, { url: 'https://example.aem.live/', path: '/', ...extra });
  const [cards, columns] = json.sections[0].content;
  assert.equal(cards.items[0].model, 'card');
  assert.deepEqual(cards.items[0].fields.image, { src: 'https://example.aem.live/c.jpg', alt: '' });
  assert.equal(cards.items[0].fields.text.text, 'Fast');
  assert.deepEqual(columns.rows, [[
    [{ type: 'richtext', html: 'Left', text: 'Left' }],
    [{ type: 'link', text: 'Go', href: 'https://example.aem.live/x' }],
  ]]);
});
