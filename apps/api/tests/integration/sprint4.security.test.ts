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
    expect(r2.status).toBe(201);
    expect(r3.status).toBe(429);
    const errBody = await r3.json();
    expect(errBody.error.code).toBe('RATE_LIMITED');
  });
});
