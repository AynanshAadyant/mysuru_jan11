import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { InMemoryRateLimiter } from '../../src/middleware/rateLimit.js';
import { createTestDbAdapter } from '../helpers/testDb.js';

describe('Sprint 4 Security Audit Tests', () => {
  it('enforces Secure, HttpOnly, SameSite=Lax on mysuru_sid and never leaks session_token_hash', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: true });

    const res = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sec Test',
        origin_city: 'Delhi / NCR',
        mode: 'TRAIN',
      }),
    });
    expect(res.status).toBe(201);
    const cookieHeader = res.headers.get('set-cookie') ?? '';
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('Secure');
    expect(cookieHeader).toContain('SameSite=Lax');

    const rawText = await res.text();
    expect(rawText).not.toContain('session_token_hash');

    const feedRes = await app.request('/api/travelers');
    expect(await feedRes.text()).not.toContain('session_token_hash');
  });

  it('rejects honeypot submissions, non-LinkedIn URLs, and SQL injection payloads safely', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    // Non-empty honeypot -> 400/429 rejected
    const botRes = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bot',
        origin_city: 'Mumbai',
        mode: 'BUS',
        honeypot: 'http://spam.example',
      }),
    });
    expect(botRes.status).toBe(400);

    // Invalid linkedin_url -> 400
    const badUrlRes = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Phish',
        origin_city: 'Mumbai',
        mode: 'BUS',
        contacts: { linkedin_url: 'https://evil.com/in/test' },
      }),
    });
    expect(badUrlRes.status).toBe(400);

    // SQL injection string in ?q= is safely parameterized
    const sqliRes = await app.request("/api/travelers?q=' OR 1=1; DROP TABLE users; --");
    expect(sqliRes.status).toBe(200);
    const sqliBody = await sqliRes.json();
    expect(sqliBody.items).toEqual([]);
  });

  it('enforces per-IP rate limiting with 429 RATE_LIMITED on write endpoints', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, {
      cookieSecure: false,
      rateLimiter: new InMemoryRateLimiter(2, 60_000),
    });

    const payload = JSON.stringify({
      name: 'Rate User',
      origin_city: 'Delhi / NCR',
      mode: 'TRAIN',
    });

    const r1 = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '1.2.3.4' },
      body: payload,
    });
    const r2 = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '1.2.3.4' },
      body: payload,
    });
    const r3 = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '1.2.3.4' },
      body: payload,
    });

    expect(r1.status).toBe(201);
    expect(r1.headers.get('x-ratelimit-limit')).toBe('2');
    expect(r1.headers.get('x-ratelimit-remaining')).toBe('1');
    expect(r2.status).toBe(201);
    expect(r2.headers.get('x-ratelimit-remaining')).toBe('0');
    expect(r3.status).toBe(429);
    expect(r3.headers.get('retry-after')).toBeTruthy();
    const errBody = await r3.json();
    expect(errBody.error.code).toBe('RATE_LIMITED');
  });

  it('applies stricter default rate limit on POST /api/travelers than GET /api/travelers', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    const payload = JSON.stringify({
      name: 'Tiered User',
      origin_city: 'Delhi / NCR',
      mode: 'TRAIN',
    });

    for (let i = 0; i < 5; i++) {
      const res = await app.request('/api/travelers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '9.8.7.6' },
        body: payload,
      });
      expect(res.status).toBe(201);
    }

    const sixthCreate = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '9.8.7.6' },
      body: payload,
    });
    expect(sixthCreate.status).toBe(429);
    expect(sixthCreate.headers.get('x-ratelimit-limit')).toBe('5');

    // Read bucket for the same IP is independent and still allowed
    const readRes = await app.request('/api/travelers', {
      headers: { 'cf-connecting-ip': '9.8.7.6' },
    });
    expect(readRes.status).toBe(200);
    expect(readRes.headers.get('x-ratelimit-limit')).toBe('120');
  });

  it('allows only one active status per mysuru_sid cookie and permits recreation after delete', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    const payload = JSON.stringify({
      name: 'Single Status User',
      origin_city: 'Delhi / NCR',
      mode: 'TRAIN',
    });

    const first = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    expect(first.status).toBe(201);
    const cookie = (first.headers.get('set-cookie') ?? '').split(';')[0];

    // Second POST with the same active cookie -> 409 CONFLICT
    const duplicate = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: payload,
    });
    expect(duplicate.status).toBe(409);
    const dupBody = await duplicate.json();
    expect(dupBody.error.code).toBe('CONFLICT');

    // Feed still has only 1 traveler
    const feedBeforeDelete = await app.request('/api/travelers');
    expect((await feedBeforeDelete.json()).total).toBe(1);

    // Delete existing status -> 200
    const delRes = await app.request('/api/travelers/me', {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    expect(delRes.status).toBe(200);

    // Now creating a new status even with the old stale cookie succeeds -> 201
    const recreate = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: payload,
    });
    expect(recreate.status).toBe(201);
  });
});
