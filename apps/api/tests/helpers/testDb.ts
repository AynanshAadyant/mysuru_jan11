import fs from 'node:fs';
import path from 'node:path';
import { newDb } from 'pg-mem';
import type { Pool } from 'pg';
import { PostgresAdapter } from '../../src/adapters/PostgresAdapter.js';

/**
 * Creates an isolated in-memory PostgreSQL (`pg-mem`) adapter initialized with `0001_init.sql`.
 */
export function createTestDbAdapter(): PostgresAdapter {
  const mem = newDb();
  const migrationSql = fs.readFileSync(
    path.resolve(process.cwd(), 'migrations/0001_init.sql'),
    'utf-8',
  );
  mem.public.none(migrationSql);
  const { Pool: MemPool } = mem.adapters.createPg();
  const pool = new MemPool() as unknown as Pool;
  return new PostgresAdapter(pool);
}
