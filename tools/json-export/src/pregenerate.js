#!/usr/bin/env node
/* eslint-disable no-console */
/*
 * Publish-time pre-generation of page JSON (approach E).
 *
 * Reads the site's query index (one row per published page, `lastModified` changes on
 * every publish), compares it with the manifest of the last run, and regenerates JSON only
 * for new or republished pages; JSON of unpublished pages is removed. Output is static
 * files, e.g. api/pages/en-us/about-bd.json, served by Edge Delivery from the code bus.
 *
 *   node src/pregenerate.js --out=../../api/pages [--origin=https://main--bd--sonuarun004.aem.live]
 *                           [--force] [--concurrency=3]
 */
import {
  mkdirSync, readFileSync, writeFileSync, existsSync, rmSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { exportPage, DEFAULT_ORIGIN } from './handler.js';

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, ...v] = a.replace(/^--/, '').split('=');
  return [k, v.join('=') || true];
}));
const ORIGIN = args.origin || DEFAULT_ORIGIN;
const OUT = args.out || 'api/pages';
const CONCURRENCY = Number(args.concurrency || 3);
const MANIFEST = join(OUT, 'manifest.json');

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** fetch with retries and backoff for rate limits (429) and transient errors (5xx). */
async function fetchRetry(url, init, tries = 4) {
  for (let i = 0; ; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const resp = await fetch(url, init);
    if ((resp.status !== 429 && resp.status < 500) || i >= tries - 1) return resp;
    const wait = Number(resp.headers.get('retry-after')) * 1000 || 1000 * 2 ** i;
    console.log(`  retry ${url} after ${wait} ms (HTTP ${resp.status})`);
    // eslint-disable-next-line no-await-in-loop
    await sleep(wait);
  }
}

/** All rows of the query index (paged with limit/offset). */
async function readIndex() {
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    // eslint-disable-next-line no-await-in-loop
    const resp = await fetchRetry(`${ORIGIN}/query-index.json?limit=500&offset=${offset}&cb=${Date.now()}`);
    if (!resp.ok) throw new Error(`query-index.json: HTTP ${resp.status}`);
    // eslint-disable-next-line no-await-in-loop
    const { data = [], total = 0 } = await resp.json();
    rows.push(...data);
    if (rows.length >= total || !data.length) return rows;
  }
}

const fileFor = (path) => join(OUT, `${path === '/' ? 'index' : path.replace(/^\//, '')}.json`);

async function run() {
  const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { pages: {} };
  const rows = (await readIndex()).filter((r) => r.path && !/noindex/i.test(r.robots || ''));
  const current = Object.fromEntries(rows.map((r) => [r.path, Number(r.lastModified) || 0]));

  const changed = Object.keys(current)
    .filter((p) => args.force || manifest.pages[p] !== current[p]);
  const removed = Object.keys(manifest.pages).filter((p) => !(p in current));
  console.log(`index: ${rows.length} pages | to generate: ${changed.length} | to remove: ${removed.length}`);

  const failed = [];
  const queue = [...changed];
  const worker = async () => {
    while (queue.length) {
      const path = queue.shift();
      try {
        // eslint-disable-next-line no-await-in-loop
        const result = await exportPage(path, { origin: ORIGIN, fetchImpl: fetchRetry });
        if (result.status !== 200) throw new Error(`HTTP ${result.status}`);
        const file = fileFor(path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, `${JSON.stringify({ ...result.json, generatedAt: new Date().toISOString() }, null, 2)}\n`);
        manifest.pages[path] = current[path];
        console.log(`  generated ${path} -> ${file}`);
      } catch (e) {
        failed.push(path);
        console.log(`  FAILED ${path}: ${e.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, CONCURRENCY) }, worker));

  removed.forEach((path) => {
    const file = fileFor(path);
    if (existsSync(file)) rmSync(file);
    delete manifest.pages[path];
    console.log(`  removed ${path}`);
  });

  if (changed.length || removed.length) {
    mkdirSync(OUT, { recursive: true });
    manifest.origin = ORIGIN;
    manifest.updatedAt = new Date().toISOString();
    writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  }
  if (failed.length) {
    console.log(`${failed.length} page(s) failed; they are retried on the next run`);
    process.exitCode = 1;
  }
}

run().catch((e) => { console.error(e.message); process.exit(1); });
