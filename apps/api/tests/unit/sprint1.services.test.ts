import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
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
});
