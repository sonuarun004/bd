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

## Deploy to Adobe App Builder

This folder is also an App Builder project (`app.config.yaml`): one public web action,
`bd-json-export/page` (`actions/page/index.js`), wrapping the same converter.

```
GET https://<namespace>.adobeioruntime.net/api/v1/web/bd-json-export/page/en-us/about-bd.json
GET https://<namespace>.adobeioruntime.net/api/v1/web/bd-json-export/page?path=/en-us/about-bd
```

Deployment runs from GitHub (`.github/workflows/deploy-json-export.yaml`) on every push to
`main` that changes this folder, or manually (Actions > Deploy JSON export > Run workflow):

1. In the [Adobe Developer Console](https://developer.adobe.com/console), create a project from
   the **App Builder** template (or add App Builder to an existing project). Open the
   **Production** workspace.
2. In that workspace, find the **Adobe I/O Runtime** namespace and auth key (Download all >
   the JSON contains `runtime.namespaces[0].name` and `.auth`).
3. In GitHub, Settings > Secrets and variables > Actions, add the repository secrets
   `AIO_RUNTIME_NAMESPACE` and `AIO_RUNTIME_AUTH`. Never paste them into chats or commits.
4. Run the workflow. It tests the export, deploys with `aio app deploy --no-publish`, and
   smoke-tests the About BD endpoint. Without the secrets it tests and skips the deploy.

Locally, with the same two values in `.env`: `aio app deploy --no-publish --no-web-assets`.
The action reads published pages from `ORIGIN` (in `app.config.yaml`); change it to point at
another Edge Delivery site.

## Deploy as a CDN edge worker (Cloudflare Workers)

`edge/cloudflare/worker.js` fronts the whole site on one domain:

| Request | Handled by |
|---|---|
| `/api/page/<path>.json` | JSON export (same converter), cached at the edge for `JSON_TTL` seconds |
| `/api/page/index.json` | Redirect from the site's redirects sheet, mapped to `/api/page/...` |
| everything else (`/en-us/about-bd`, `/blocks/...`, `/query-index.json`, ...) | Passed through to Edge Delivery (`ORIGIN`) with `x-forwarded-host`; `x-robots-tag` removed |

Page JSON lives under `/api/page/` so Edge Delivery's own JSON (`/query-index.json`,
`/redirects.json`, spreadsheets, `/component-models.json`) keeps working.

```bash
cd edge/cloudflare
npx wrangler dev                      # local, no account needed: http://localhost:8787
curl http://localhost:8787/api/page/en-us/about-bd.json
npx wrangler deploy --dry-run         # bundle check (~860 KB, ~210 KB gzip)
```

Deploy (`.github/workflows/deploy-json-export-cloudflare.yaml`, on pushes to `main` that touch
this folder or on demand):

1. Create a Cloudflare account (the free plan is enough for testing).
2. Create an API token with the **Edit Cloudflare Workers** template; note the **Account ID**.
3. In GitHub, add repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. Run the workflow. It tests, bundles, deploys to `https://bd-json-export.<subdomain>.workers.dev`
   and smoke-tests `/api/page/en-us/about-bd.json`. Without the secrets it only tests and bundles.
5. For a production domain, add a `routes` entry in `wrangler.toml` for the Cloudflare zone, and
   follow Adobe's bring-your-own-CDN setup for Cloudflare (push invalidation, production host in
   the site configuration).

**Akamai EdgeWorkers** (bd.com's CDN) can reuse `src/converter.js`, but EdgeWorkers have tighter
limits than Workers (bundle size, CPU time, sub-request rules), so the bundle and the HTML parser
would need trimming, and the route is configured in the Akamai property (`/api/page/*` to the
EdgeWorker). This needs BD's Akamai account.

## Deploy elsewhere

`src/handler.js` exports a standard `fetch(request, env)` handler:

- **CDN edge worker** (Cloudflare Workers, Fastly Compute, or similar): deploy the handler and
  route `/*.json` (or an `api.` host) to it. Set `ORIGIN` to the live site.
- **Adobe App Builder / Node container**: wrap the handler (see `src/server.js`).

Responses are `public, max-age=300` with CORS `*`; the page's `last-modified` is passed on.
Redirects from the site's redirects sheet are followed (`/index.json` -> `/en-us/about-bd.json`).

To keep consumers fresh after a publish, purge the JSON URL in your CDN when the page is
published (Edge Delivery publish webhooks or the admin API job status can trigger it).
