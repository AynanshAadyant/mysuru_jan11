import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { Pool } from 'pg';
import { PostgresAdapter } from './adapters/PostgresAdapter.js';
import { createApp } from './app.js';

/**
 * Loads key=value pairs from `.dev.vars` into `process.env` when running locally.
 */
function loadDevVars(): void {
  const devVarsPath = path.resolve(process.cwd(), '.dev.vars');
  if (!fs.existsSync(devVarsPath)) return;
  const lines = fs.readFileSync(devVarsPath, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const rawVal = trimmed.slice(eqIndex + 1).trim();
    const value = rawVal.replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadDevVars();

const databaseUrl =
  process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/mysuru_jan11';
const port = Number(process.env.PORT ?? 8787);

const pool = new Pool({ connectionString: databaseUrl });
const app = createApp(new PostgresAdapter(pool), {
  cookieSecure: process.env.COOKIE_SECURE === 'true',
});

console.log(`mysuru-jan11 API listening on http://localhost:${port}`);
serve({ fetch: app.fetch, port });
