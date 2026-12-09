# JSON export for Edge Delivery pages

Turns a published page into channel-neutral JSON so apps, kiosks, portals or chat
assistants can use the same content the website shows.

- **Server-side rendering stays with Edge Delivery.** The page is authored in Universal
  Editor, published, and delivered as complete HTML. This tool reads that published page;
  it never talks to AEM author or publish at request time.
- **Field names come from the block models.** Each block cell is mapped to the field of the
  block's Universal Editor model (`blocks/*/_*.json`, aggregated in `component-models.json`),
  so a hero is `{ image, title, titleType }` and a profile card is
  `{ image, title, link, role }`. The models are read from the site itself, so the JSON
  follows the code without a separate schema.

## Output (`schema: "eds-page/1"`)

```json
{
  "schema": "eds-page/1",
  "path": "/en-us/about-bd",
  "url": "https://main--bd--sonuarun004.aem.live/en-us/about-bd",
  "locale": "en-us",
  "lastModified": "...",
  "metadata": { "title": "...", "description": "...", "image": "...", "og:title": "..." },
  "sections": [
    { "id": "section-1", "content": [
      { "type": "block", "name": "hero-split", "model": "hero-split",
        "fields": { "image": { "src": "...", "alt": "..." }, "title": "...", "titleType": "h1" } } ] },
    { "id": "section-2", "content": [
      { "type": "block", "name": "tabs-sections", "items": [
        { "model": "tabs-sections-item", "fields": { "label": "About BD", "panelId": "aboutbd" },
          "sections": ["section-3", "section-4"] } ] } ] },
    { "id": "section-3", "style": ["split"], "tab": "aboutbd", "content": [
      { "type": "heading", "level": 2, "text": "Our Company" },
      { "type": "richtext", "html": "<p>...</p>", "text": "..." } ] }
  ]
}
```

- `sections[]` keep page order. Section metadata becomes properties (`style` is a list,
  `tab` is the tab a section belongs to).
- Blocks: single-model blocks have `fields`; container blocks have `items[]`, each with its
  item `model` and `fields`. Unknown blocks fall back to `rows` (cell HTML).
- Field values: images are `{ src, alt }` (absolute, without delivery resize parameters, so a
  channel can request its own size); links are `{ href, text? }`; rich text is `{ html, text }`;
  grouped fields (e.g. `media_image1..3`) become one array (`media`).
- Default content: `heading`, `richtext`, `list`, `image`, `link`.
- Tabs: each `tabs-sections` item lists the ids of the sections it collects.

See `examples/about-bd.json` for the full About BD page.

## Run it

```bash
npm install
npm test

# export a page from the live site (or --origin=https://main--bd--sonuarun004.aem.page)
node src/cli.js /en-us/about-bd --out=about-bd.json

# convert a local .plain.html instead of the published page
node src/cli.js /en-us/about-bd --file=../../content/en-us/about-bd.plain.html --models=../..

# serve GET /<path>.json locally
PORT=8787 node src/server.js
curl http://localhost:8787/en-us/about-bd.json
```

## Deploy

`src/handler.js` exports a standard `fetch(request, env)` handler:

- **CDN edge worker** (Cloudflare Workers, Fastly Compute, or similar): deploy the handler and
  route `/*.json` (or an `api.` host) to it. Set `ORIGIN` to the live site.
- **Adobe App Builder / Node container**: wrap the handler (see `src/server.js`).

Responses are `public, max-age=300` with CORS `*`; the page's `last-modified` is passed on.
Redirects from the site's redirects sheet are followed (`/index.json` -> `/en-us/about-bd.json`).

To keep consumers fresh after a publish, purge the JSON URL in your CDN when the page is
published (Edge Delivery publish webhooks or the admin API job status can trigger it).
