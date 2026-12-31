import fs from 'node:fs';
import path from 'node:path';
import { newDb } from 'pg-mem';
import type { Pool } from 'pg';
import { PostgresAdapter } from '../../src/adapters/PostgresAdapter.js';

/**
 * Creates an isolated in-memory PostgreSQL (`pg-mem`) adapter initialized with all `migrations/*.sql`.
 */
export function createTestDbAdapter(): PostgresAdapter {
  const mem = newDb();
  const migrationsDir = path.resolve(process.cwd(), 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    mem.public.none(sql);
  }
  const { Pool: MemPool } = mem.adapters.createPg();
  const pool = new MemPool() as unknown as Pool;
  return new PostgresAdapter(pool);
}
