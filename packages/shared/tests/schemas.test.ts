import { describe, expect, it } from 'vitest';
import {
  CreateTravelerSchema,
  CreateUpdateSchema,
  ORIGIN_CITY_COORDS,
  PatchTravelerSchema,
  STATUS_PROGRESS_MAP,
  TravelPhaseInputSchema,
  computeJourneyProgress,
} from '../src/index.js';

describe('@mysuru/shared schemas & constants', () => {
  it('validates CreateTravelerSchema with optional contacts and length limits', () => {
    const valid = CreateTravelerSchema.safeParse({
      name: 'Aynansh Aadyant',
      origin_city: 'Delhi / NCR',
      mode: 'TRAIN',
      contacts: {
        linkedin_url: 'https://www.linkedin.com/in/example',
        telegram_handle: '@aynansh',
      },
    });
    expect(valid.success).toBe(true);

    const badLinkedin = CreateTravelerSchema.safeParse({
      name: 'Test',
      origin_city: 'Mumbai',
      mode: 'FLIGHT',
      contacts: {
        linkedin_url: 'https://evil.example.com/in/phish',
      },
    });
    expect(badLinkedin.success).toBe(false);

    const tooLongNote = CreateTravelerSchema.safeParse({
      name: 'Test',
      origin_city: 'Mumbai',
      mode: 'FLIGHT',
      location_note: 'x'.repeat(141),
    });
    expect(tooLongNote.success).toBe(false);
  });

  it('requires at least one section in PatchTravelerSchema', () => {
    expect(PatchTravelerSchema.safeParse({}).success).toBe(false);
    expect(
      PatchTravelerSchema.safeParse({ live_state: { status: 'ON_CAMPUS' } }).success,
    ).toBe(true);
  });

  it('enforces 160 char limit on CreateUpdateSchema', () => {
    expect(CreateUpdateSchema.safeParse({ message: 'x'.repeat(161) }).success).toBe(false);
    expect(CreateUpdateSchema.safeParse({ message: 'At food court!', tag: 'FOOD_COURT' }).success).toBe(true);
  });

  it('exports reference origin cities and status progress map', () => {
    expect(ORIGIN_CITY_COORDS['Delhi / NCR']).toEqual({ lat: 28.6139, lng: 77.209 });
    expect(STATUS_PROGRESS_MAP.ON_CAMPUS).toBe(100);
  });

  it('validates TravelPhaseInputSchema requires end_at after start_at', () => {
    expect(
      TravelPhaseInputSchema.safeParse({
        from_location: 'Delhi',
        to_location: 'Bengaluru',
        mode: 'FLIGHT',
        start_at: '2027-01-10T09:00:00Z',
        end_at: '2027-01-10T06:00:00Z',
      }).success,
    ).toBe(false);

    expect(
      TravelPhaseInputSchema.safeParse({
        from_location: 'Delhi',
        to_location: 'Bengaluru',
        mode: 'FLIGHT',
        start_at: '2027-01-10T06:00:00Z',
        end_at: '2027-01-10T09:00:00Z',
      }).success,
    ).toBe(true);
  });

  it('computes phase-wise and overall progress in hours', () => {
    const phases = [
      {
        from_location: 'Delhi',
        to_location: 'Bengaluru',
        mode: 'FLIGHT' as const,
        start_at: '2027-01-10T06:00:00Z',
        end_at: '2027-01-10T09:00:00Z', // 3h
      },
      {
        from_location: 'Bengaluru',
        to_location: 'Mysuru',
        mode: 'BUS' as const,
        start_at: '2027-01-10T10:00:00Z',
        end_at: '2027-01-10T14:00:00Z', // 4h
      },
    ];
    // Total span: 06:00 -> 14:00 = 8.0h. At 12:00 (6.0h elapsed), overall = 75%.
    // Phase 1 is COMPLETED (100%), Phase 2 is ACTIVE (2h / 4h = 50%).
    const res = computeJourneyProgress(phases, 'IN_TRANSIT', new Date('2027-01-10T12:00:00Z'));
    expect(res.total_hours).toBe(8);
    expect(res.elapsed_hours).toBe(6);
    expect(res.progress).toBe(75);
    expect(res.phases[0].state).toBe('COMPLETED');
    expect(res.phases[0].progress).toBe(100);
    expect(res.phases[1].state).toBe('ACTIVE');
    expect(res.phases[1].progress).toBe(50);
  });
});
