import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { PostgresAdapter, createPgPoolFromEnv } from './adapters/PostgresAdapter.js';
import { createApp } from './app.js';
import { DatabaseService } from './services/DatabaseService.js';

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

/**
 * Verifies the database connection, ensures required tables exist, and starts the HTTP server.
 */
export async function startServer(): Promise<void> {
  loadDevVars();

  const port = Number(process.env.PORT ?? 8787);
  const pool = createPgPoolFromEnv(process.env);
  const adapter = new PostgresAdapter(pool);
  const db = new DatabaseService(adapter);

  try {
    await db.verifyConnection();
    console.log('Database connection verified.');

    await db.ensureSchema();
    console.log('Database schema verified.');
  } catch (error) {
    await pool.end().catch(() => {});
    throw error;
  }

  const app = createApp(adapter, {
    cookieSecure: process.env.COOKIE_SECURE === 'true',
  });

  console.log(`mysuru-jan11 API listening on http://localhost:${port}`);
  serve({ fetch: app.fetch, port });
}

if (!process.env.VITEST) {
  startServer().catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
}
