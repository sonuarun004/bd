#!/usr/bin/env node
/* eslint-disable no-console */
/*
 * Export a page as JSON from the command line.
 *
 *   node src/cli.js /en-us/about-bd                       # from the live site
 *   node src/cli.js /en-us/about-bd --origin=https://main--bd--sonuarun004.aem.page
 *   node src/cli.js /en-us/about-bd --file=../../content/en-us/about-bd.plain.html --models=../..
 *   add --out=about-bd.json to write a file instead of stdout
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseHTML } from 'linkedom';
import { pageToJson } from './converter.js';
import { exportPage, DEFAULT_ORIGIN } from './handler.js';

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => {
  const [k, ...v] = a.slice(2).split('=');
  return [k, v.join('=') || true];
}));
const path = process.argv.slice(2).find((a) => !a.startsWith('--')) || '/';

async function run() {
  let json;
  if (args.file) {
    const dir = args.models || '.';
    const read = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const { document } = parseHTML(`<html><head></head><body><main>${readFileSync(args.file, 'utf8')}</main></body></html>`);
    json = pageToJson(document, {
      url: `${args.origin || DEFAULT_ORIGIN}${path}`,
      path,
      models: read('component-models.json'),
      definition: read('component-definition.json'),
      filters: read('component-filters.json'),
    });
  } else {
    const result = await exportPage(path, { origin: args.origin || DEFAULT_ORIGIN });
    if (result.status !== 200) throw new Error(`HTTP ${result.status}${result.location ? ` -> ${result.location}` : ''}`);
    json = result.json;
  }
  const out = JSON.stringify(json, null, 2);
  if (args.out) writeFileSync(args.out, `${out}\n`);
  else process.stdout.write(`${out}\n`);
}

run().catch((e) => { console.error(e.message); process.exit(1); });
