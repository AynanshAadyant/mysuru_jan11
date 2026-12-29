import { describe, expect, it } from 'vitest';
import {
  CreateTravelerSchema,
  CreateUpdateSchema,
  ORIGIN_CITY_COORDS,
  PatchTravelerSchema,
  STATUS_PROGRESS_MAP,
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
});
