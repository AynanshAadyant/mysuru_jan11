import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createTestDbAdapter } from '../helpers/testDb.js';

describe('Sprint 1 Integration Tests — Travelers & Cookie Session', () => {
  it('POST /api/travelers atomically creates normalized rows, issues mysuru_sid cookie, and GET /api/me authenticates', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    // Unauthenticated GET /api/me returns 401
    const unauthRes = await app.request('/api/me');
    expect(unauthRes.status).toBe(401);

    // Create traveler
    const createRes = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aynansh Aadyant',
        college: 'MAIT',
        origin_city: 'Delhi / NCR',
        avatar_emoji: '🧑‍💻',
        role: 'SE',
        mode: 'TRAIN',
        transport_ref: '12782 Swarna Jayanti',
        status: 'IN_TRANSIT',
        location_note: 'Crossing Bhopal',
        contacts: {
          telegram_handle: '@aynansh',
          linkedin_url: 'https://linkedin.com/in/example',
        },
      }),
    });

    expect(createRes.status).toBe(201);
    const setCookie = createRes.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('mysuru_sid=');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');

    const created = await createRes.json();
    expect(created.name).toBe('Aynansh Aadyant');
    expect(created.origin_lat).toBe(28.6139);
    expect(created.progress).toBe(42);
    expect(created.session_token_hash).toBeUndefined();

    const cookiePair = setCookie.split(';')[0];

    // Authenticated GET /api/me returns 200
    const meRes = await app.request('/api/me', {
      headers: { Cookie: cookiePair },
    });
    expect(meRes.status).toBe(200);
    const meBody = await meRes.json();
    expect(meBody.id).toBe(created.id);
    expect(meBody.friend_ids).toEqual([]);
    expect(meBody.session_token_hash).toBeUndefined();
  });

  it('GET /api/travelers sorts friends first and supports limit/offset pagination', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    // Create Peer A (stranger)
    const resA = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Peer Alpha',
        origin_city: 'Mumbai',
        mode: 'FLIGHT',
        status: 'BOARDING',
      }),
    });
    const peerA = await resA.json();

    // Create Peer B (no friend)
    await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Peer Beta',
        origin_city: 'Kolkata',
        mode: 'TRAIN',
        status: 'PLANNING',
      }),
    });

    // Create Peer C with initial_friend_id = Peer Alpha
    const resC = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Peer Gamma',
        origin_city: 'Delhi / NCR',
        mode: 'TRAIN',
        status: 'IN_TRANSIT',
        initial_friend_id: peerA.id,
      }),
    });
    const cookieC = (resC.headers.get('set-cookie') ?? '').split(';')[0];

    const feedRes = await app.request('/api/travelers?limit=2&offset=0', {
      headers: { Cookie: cookieC },
    });
    expect(feedRes.status).toBe(200);
    const feed = await feedRes.json();

    expect(feed.total).toBe(3);
    expect(feed.limit).toBe(2);
    expect(feed.offset).toBe(0);
    expect(feed.has_more).toBe(true);
    expect(feed.items).toHaveLength(2);
    // Peer Alpha must be pinned first because is_friend = true for Peer C
    expect(feed.items[0].id).toBe(peerA.id);
    expect(feed.items[0].is_friend).toBe(true);
    expect(feed.items[0].session_token_hash).toBeUndefined();
  });
});
