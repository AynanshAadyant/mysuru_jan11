import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { newDb } from 'pg-mem';
import type { Pool } from 'pg';
import type { DbAdapter } from '../../src/adapters/DbAdapter.js';
import { PostgresAdapter, buildPgPoolConfig } from '../../src/adapters/PostgresAdapter.js';
import { DatabaseService } from '../../src/services/DatabaseService.js';
import { FeedSortService } from '../../src/services/FeedSortService.js';
import { GeoService } from '../../src/services/GeoService.js';
import { SessionService } from '../../src/services/SessionService.js';

describe('Sprint 1 Unit Tests — Core Services', () => {
  it('SessionService generates unique 64-char hex tokens and deterministic SHA-256 hashes', async () => {
    const session = new SessionService();
    const tokenA = session.generateRawToken();
    const tokenB = session.generateRawToken();

    expect(tokenA).toHaveLength(64);
    expect(tokenB).toHaveLength(64);
    expect(tokenA).not.toBe(tokenB);

    const hashA1 = await session.hashToken(tokenA);
    const hashA2 = await session.hashToken(tokenA);
    expect(hashA1).toHaveLength(64);
    expect(hashA1).toBe(hashA2);
    expect(hashA1).not.toBe(tokenA);
  });

  it('SessionService attaches HttpOnly, SameSite=Lax, Max-Age=7776000 cookie', async () => {
    const session = new SessionService();
    const app = new Hono();
    app.get('/set', (c) => {
      session.attachCookie(c, 'raw-token-123', true);
      return c.json({ ok: true });
    });

    const res = await app.request('/set');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('mysuru_sid=raw-token-123');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Secure');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Max-Age=7776000');
  });

  it('GeoService resolves known origin cities and returns nulls for unknown cities', () => {
    const geo = new GeoService();
    expect(geo.resolveOriginCoords('Delhi / NCR')).toEqual({ lat: 28.6139, lng: 77.209 });
    expect(geo.resolveOriginCoords('delhi / ncr')).toEqual({ lat: 28.6139, lng: 77.209 });
    expect(geo.resolveOriginCoords('Unknown Town')).toEqual({ lat: null, lng: null });
  });

  it('FeedSortService maps TravelStatus to progress percentages', () => {
    const feedSort = new FeedSortService();
    expect(feedSort.getProgressForStatus('PLANNING')).toBe(5);
    expect(feedSort.getProgressForStatus('BOARDING')).toBe(15);
    expect(feedSort.getProgressForStatus('IN_TRANSIT')).toBe(42);
    expect(feedSort.getProgressForStatus('REACHED_CITY')).toBe(68);
    expect(feedSort.getProgressForStatus('EN_ROUTE_CAMPUS')).toBe(84);
    expect(feedSort.getProgressForStatus('ON_CAMPUS')).toBe(100);
  });

  it('buildPgPoolConfig uses individual credentials in dev and DATABASE_URL in production', () => {
    const devConfig = buildPgPoolConfig({
      APP_ENV: 'development',
      DB_HOST: '127.0.0.1',
      DB_PORT: '5433',
      DB_USER: 'devuser',
      DB_PASSWORD: 'secret',
      DB_NAME: 'mysuru_dev',
      DATABASE_URL: 'postgres://ignored-in-dev',
    });
    expect(devConfig).toEqual({
      host: '127.0.0.1',
      port: 5433,
      user: 'devuser',
      password: 'secret',
      database: 'mysuru_dev',
    });

    const prodConfig = buildPgPoolConfig({
      APP_ENV: 'production',
      DB_HOST: 'localhost',
      DATABASE_URL: 'postgres://prod:pass@db.example.com:5432/mysuru',
    });
    expect(prodConfig).toEqual({
      connectionString: 'postgres://prod:pass@db.example.com:5432/mysuru',
    });
  });

  it('DatabaseService.verifyConnection resolves on healthy DB and rejects on connection failure', async () => {
    const mem = newDb();
    const { Pool: MemPool } = mem.adapters.createPg();
    const healthyDb = new DatabaseService(new PostgresAdapter(new MemPool() as unknown as Pool));
    await expect(healthyDb.verifyConnection()).resolves.toBeUndefined();

    const failingAdapter: DbAdapter = {
      query: async () => [],
      queryOne: async () => {
        throw new Error('ECONNREFUSED');
      },
      execute: async () => ({ changes: 0 }),
      batch: async () => {},
    };
    const failingDb = new DatabaseService(failingAdapter);
    await expect(failingDb.verifyConnection()).rejects.toThrow('ECONNREFUSED');
  });

  it('DatabaseService.ensureSchema creates all 7 tables on an empty DB and is idempotent', async () => {
    const mem = newDb();
    const { Pool: MemPool } = mem.adapters.createPg();
    const adapter = new PostgresAdapter(new MemPool() as unknown as Pool);
    const db = new DatabaseService(adapter);

    await db.ensureSchema();
    await expect(db.ensureSchema()).resolves.toBeUndefined();

    const tables = [
      'users',
      'user_profiles',
      'travel_timelines',
      'live_states',
      'user_contacts',
      'friendships',
      'status_updates',
    ];
    for (const table of tables) {
      await expect(adapter.query(`SELECT 1 FROM ${table} LIMIT 1`)).resolves.toEqual([]);
    }
  });
});
