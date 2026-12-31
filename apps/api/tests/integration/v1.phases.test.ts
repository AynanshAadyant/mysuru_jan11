import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createTestDbAdapter } from '../helpers/testDb.js';

describe('v1 Multi-Phase Travel & Hourly Progress Integration', () => {
  it('creates multi-phase itinerary, computes hourly progress, and updates phases via PATCH', async () => {
    const adapter = createTestDbAdapter();
    const app = createApp(adapter, { cookieSecure: false });

    const now = Date.now();
    const p1Start = new Date(now - 3 * 3_600_000).toISOString(); // 3h ago
    const p1End = new Date(now - 1 * 3_600_000).toISOString(); // 1h ago (2h flight, completed)
    const p2Start = new Date(now - 0.5 * 3_600_000).toISOString(); // 0.5h ago
    const p2End = new Date(now + 1.5 * 3_600_000).toISOString(); // 1.5h from now (2h bus, 25% done)

    const createRes = await app.request('/api/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Karan Sharma',
        origin_city: 'Delhi / NCR',
        mode: 'FLIGHT',
        status: 'IN_TRANSIT',
        journey_start_at: p1Start,
        collab_from: p1End,
        collab_to: p2Start,
        phases: [
          {
            from_location: 'Delhi (DEL)',
            to_location: 'Bengaluru (BLR)',
            mode: 'FLIGHT',
            transport_ref: '6E-2142',
            start_at: p1Start,
            end_at: p1End,
            collab_note: 'Landing T2',
          },
          {
            from_location: 'Bengaluru (BLR)',
            to_location: 'Mysuru',
            mode: 'BUS',
            transport_ref: 'KSRTC Airavat',
            start_at: p2Start,
            end_at: p2End,
          },
        ],
      }),
    });

    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.phases).toHaveLength(2);
    expect(created.phases[0].from_location).toBe('Delhi (DEL)');
    expect(created.phases[0].state).toBe('COMPLETED');
    expect(created.phases[1].state).toBe('ACTIVE');
    expect(created.total_hours).toBeCloseTo(4.5, 1);
    expect(created.elapsed_hours).toBeCloseTo(3, 1);
    expect(created.progress).toBeGreaterThanOrEqual(65);
    expect(created.progress).toBeLessThanOrEqual(68);

    const cookie = (createRes.headers.get('set-cookie') ?? '').split(';')[0];

    // PATCH with updated phases
    const patchRes = await app.request('/api/travelers/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        phases: [
          {
            from_location: 'Delhi (DEL)',
            to_location: 'Mysuru',
            mode: 'TRAIN',
            transport_ref: '12782',
            start_at: p1Start,
            end_at: p2End,
          },
        ],
      }),
    });

    expect(patchRes.status).toBe(200);
    const patched = await patchRes.json();
    expect(patched.phases).toHaveLength(1);
    expect(patched.phases[0].mode).toBe('TRAIN');
  });
});
