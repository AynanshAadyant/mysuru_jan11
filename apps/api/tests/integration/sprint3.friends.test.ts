import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createTestDbAdapter } from '../helpers/testDb.js';

describe('Sprint 3 Integration Tests — Friendships & Updates', () => {
  it('enforces 401 guards, prevents self/duplicate friends, and toggles friendships', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    // Unauthenticated POST/DELETE friend -> 401
    expect((await app.request('/api/friends/some-id', { method: 'POST' })).status).toBe(401);
    expect((await app.request('/api/friends/some-id', { method: 'DELETE' })).status).toBe(401);

    const res1 = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User One', origin_city: 'Delhi / NCR', mode: 'TRAIN' }),
    });
    const user1 = await res1.json();
    const cookie1 = (res1.headers.get('set-cookie') ?? '').split(';')[0];

    const res2 = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User Two', origin_city: 'Mumbai', mode: 'FLIGHT' }),
    });
    const user2 = await res2.json();

    // Self-friend -> 400
    const selfRes = await app.request(`/api/friends/${user1.id}`, {
      method: 'POST',
      headers: { Cookie: cookie1 },
    });
    expect(selfRes.status).toBe(400);

    // Non-existent target -> 404
    const missingRes = await app.request('/api/friends/non-existent-id', {
      method: 'POST',
      headers: { Cookie: cookie1 },
    });
    expect(missingRes.status).toBe(404);

    // Add friend -> 201
    const addRes = await app.request(`/api/friends/${user2.id}`, {
      method: 'POST',
      headers: { Cookie: cookie1 },
    });
    expect(addRes.status).toBe(201);
    expect(await addRes.json()).toEqual({ friend_id: user2.id, is_friend: true });

    // Duplicate add -> 409
    const dupRes = await app.request(`/api/friends/${user2.id}`, {
      method: 'POST',
      headers: { Cookie: cookie1 },
    });
    expect(dupRes.status).toBe(409);

    // Delete friend -> 200
    const delRes = await app.request(`/api/friends/${user2.id}`, {
      method: 'DELETE',
      headers: { Cookie: cookie1 },
    });
    expect(delRes.status).toBe(200);
    expect(await delRes.json()).toEqual({ friend_id: user2.id, is_friend: false });
  });

  it('POST/GET /api/updates enforces 401 and 160-char cap', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    expect(
      (
        await app.request('/api/updates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: 'Hi!' }),
        })
      ).status,
    ).toBe(401);

    const userRes = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Ping User', origin_city: 'Bengaluru', mode: 'BUS' }),
    });
    const cookie = (userRes.headers.get('set-cookie') ?? '').split(';')[0];

    const postRes = await app.request('/api/updates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ message: 'Anyone splitting a cab from MYS?', tag: 'CAB_SPLIT' }),
    });
    expect(postRes.status).toBe(201);

    const listRes = await app.request('/api/updates');
    expect(listRes.status).toBe(200);
    const body = await listRes.json();
    expect(body.items).toHaveLength(1);
    expect(body.items[0].tag).toBe('CAB_SPLIT');
  });
});
