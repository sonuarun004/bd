import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { parsePlainHtml, fetchPage } from '../client/plain-client.js';

const parse = (h) => parseHTML(h).document;
const PAGE_URL = 'https://main--bd--sonuarun004.aem.live/en-us/about-bd';
const PLAIN = `
<div><div class="hero-split"><div><div><picture><img src="./media_1aa8.png?width=750&format=png" alt="Hero"></picture></div></div><div><div><h1 id="t">Advancing</h1></div></div></div></div>
<div class="split" data-tab="leadership"><h2>Executive Leadership</h2>
  <div class="cards-profile"><div><div><picture><img src="./media_1ff4.png?width=750" alt="Tom"></picture></div><div>Tom Polen</div><div><a href="/en-us/x">/en-us/x</a></div><div>CEO</div></div></div>
  <p><a href="/en-us/more">Learn More</a></p><ul><li>One</li><li>Two</li></ul></div>
<div></div>`;

test('blocks come back as positional rows and cells (no field names)', () => {
  const page = parsePlainHtml(PLAIN, { url: PAGE_URL, parse });
  assert.equal(page.path, '/en-us/about-bd');
  assert.equal(page.sections.length, 2, 'empty sections are dropped');
  const [hero] = page.sections[0].content;
  assert.equal(hero.name, 'hero-split');
  assert.deepEqual(hero.rows[0][0], { text: '', images: [{ src: 'https://main--bd--sonuarun004.aem.live/en-us/media_1aa8.png', alt: 'Hero' }] });
  assert.equal(hero.rows[1][0].text, 'Advancing');
  const cards = page.sections[1].content[1];
  assert.deepEqual(cards.rows[0].map((c) => c.text), ['', 'Tom Polen', '/en-us/x', 'CEO']);
});

test('section metadata and default content are kept', () => {
  const [, sec] = parsePlainHtml(PLAIN, { url: PAGE_URL, parse }).sections;
  assert.deepEqual(sec.style, ['split']);
  assert.equal(sec.tab, 'leadership');
  assert.deepEqual(sec.content[0], { type: 'heading', level: 2, text: 'Executive Leadership' });
  assert.deepEqual(sec.content[2], { type: 'link', text: 'Learn More', href: 'https://main--bd--sonuarun004.aem.live/en-us/more' });
  assert.deepEqual(sec.content[3], { type: 'list', ordered: false, items: ['One', 'Two'] });
});

test('fetchPage reads <path>.plain.html from the origin', async () => {
  let asked;
  const fetchImpl = async (u) => { asked = u; return new Response(PLAIN, { status: 200 }); };
  const page = await fetchPage('/en-us/about-bd', { parse, fetchImpl });
  assert.equal(asked, `${PAGE_URL}.plain.html`);
  assert.equal(page.sections.length, 2);
  await assert.rejects(fetchPage('/x', { parse, fetchImpl: async () => new Response('', { status: 404 }) }), /HTTP 404/);
});
