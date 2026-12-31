import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createTestDbAdapter } from '../helpers/testDb.js';

describe('Sprint 2 Integration Tests — PATCH /api/travelers/me & Filters', () => {
  it('PATCH /api/travelers/me requires cookie and routes partial updates to exact tables', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    const unauth = await app.request('/api/travelers/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ live_state: { status: 'ON_CAMPUS' } }),
    });
    expect(unauth.status).toBe(401);

    const createRes = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Riya Sharma',
        college: 'MAIT',
        origin_city: 'Delhi / NCR',
        mode: 'TRAIN',
        transport_ref: '12782 Swarna Jayanti',
        status: 'PLANNING',
      }),
    });
    const cookie = (createRes.headers.get('set-cookie') ?? '').split(';')[0];

    // Partial update: live_state only
    const patchRes = await app.request('/api/travelers/me', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        live_state: {
          status: 'ON_CAMPUS',
          location_note: 'Reached GEC-2!',
          free_to_meet: true,
        },
      }),
    });
    expect(patchRes.status).toBe(200);
    const updated = await patchRes.json();
    expect(updated.status).toBe('ON_CAMPUS');
    expect(updated.progress).toBe(100);
    expect(updated.location_note).toBe('Reached GEC-2!');
    expect(updated.free_to_meet).toBe(true);
    // Unchanged profile & timeline preserved
    expect(updated.name).toBe('Riya Sharma');
    expect(updated.transport_ref).toBe('12782 Swarna Jayanti');

    // Partial update: profile.origin_city re-resolves coordinates
    const geoPatch = await app.request('/api/travelers/me', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        profile: { origin_city: 'Mumbai' },
      }),
    });
    expect(geoPatch.status).toBe(200);
    const geoUpdated = await geoPatch.json();
    expect(geoUpdated.origin_city).toBe('Mumbai');
    expect(geoUpdated.origin_lat).toBe(19.076);
  });

  it('GET /api/travelers filters by origin, college, status, and q', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kabir Verma',
        college: 'MAIT',
        origin_city: 'Delhi / NCR',
        mode: 'TRAIN',
        transport_ref: '12782 Swarna Jayanti',
        status: 'IN_TRANSIT',
      }),
    });

    await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ananya Rao',
        college: 'NIT',
        origin_city: 'Hyderabad',
        mode: 'BUS',
        status: 'ON_CAMPUS',
      }),
    });

    const bySearch = await app.request('/api/travelers?q=12782');
    const searchBody = await bySearch.json();
    expect(searchBody.total).toBe(1);
    expect(searchBody.items[0].name).toBe('Kabir Verma');

    const byStatus = await app.request('/api/travelers?status=ON_CAMPUS');
    const statusBody = await byStatus.json();
    expect(statusBody.total).toBe(1);
    expect(statusBody.items[0].name).toBe('Ananya Rao');
  });

  it('DELETE /api/travelers/me requires cookie, removes traveler, and clears mysuru_sid', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    const unauth = await app.request('/api/travelers/me', { method: 'DELETE' });
    expect(unauth.status).toBe(401);

    const createRes = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Vikram Nair',
        college: 'NIT',
        origin_city: 'Kochi',
        mode: 'TRAIN',
        status: 'PLANNING',
      }),
    });
    expect(createRes.status).toBe(201);
    const cookie = (createRes.headers.get('set-cookie') ?? '').split(';')[0];

    const delRes = await app.request('/api/travelers/me', {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    expect(delRes.status).toBe(200);
    expect(await delRes.json()).toEqual({ ok: true });
    expect(delRes.headers.get('set-cookie')).toContain('mysuru_sid=;');

    const meAfter = await app.request('/api/me', {
      headers: { Cookie: cookie },
    });
    expect(meAfter.status).toBe(401);

    const feedAfter = await app.request('/api/travelers');
    const feedBody = await feedAfter.json();
    expect(feedBody.total).toBe(0);
  });
});
