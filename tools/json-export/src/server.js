#!/usr/bin/env node
/* eslint-disable no-console */
/*
 * Minimal Node server around the fetch handler, for local testing or a container deploy.
 *   PORT=8787 ORIGIN=https://main--bd--sonuarun004.aem.live node src/server.js
 *   curl http://localhost:8787/en-us/about-bd.json
 */
import { createServer } from 'node:http';
import handler from './handler.js';

const port = Number(process.env.PORT || 8787);
const env = { ORIGIN: process.env.ORIGIN };

createServer(async (req, res) => {
  const request = new Request(`http://localhost:${port}${req.url}`, { method: req.method });
  const response = await handler.fetch(request, env);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, () => console.log(`JSON export listening on http://localhost:${port} (origin ${env.ORIGIN || 'live'})`));
