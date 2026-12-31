import { z } from 'zod';

/**
 * Travel status phases matching `docs/design_system.md` and `docs/map_and_geo_spec.md`.
 */
export const TravelStatusEnum = z.enum([
  'PLANNING',
  'BOARDING',
  'IN_TRANSIT',
  'REACHED_CITY',
  'EN_ROUTE_CAMPUS',
  'ON_CAMPUS',
]);

export type TravelStatus = z.infer<typeof TravelStatusEnum>;

/**
 * Supported transport modes.
 */
export const TravelModeEnum = z.enum(['TRAIN', 'FLIGHT', 'BUS', 'CAR', 'OTHER']);
export type TravelMode = z.infer<typeof TravelModeEnum>;

/**
 * Mini status feed tags matching `docs/project_features.md`.
 */
export const UpdateTagEnum = z.enum(['TRANSIT', 'CAB_SPLIT', 'FOOD_COURT', 'MEETUP', 'GENERAL']);
export type UpdateTag = z.infer<typeof UpdateTagEnum>;

/**
 * Status to progress percentage mapping (`docs/design_system.md`).
 */
export const STATUS_PROGRESS_MAP: Record<TravelStatus, number> = {
  PLANNING: 5,
  BOARDING: 15,
  IN_TRANSIT: 42,
  REACHED_CITY: 68,
  EN_ROUTE_CAMPUS: 84,
  ON_CAMPUS: 100,
};

const emptyToNull = (v: unknown) =>
  typeof v === 'string' && v.trim() === '' ? null : v;

const optionalShortString = (max: number) =>
  z.preprocess(emptyToNull, z.string().trim().max(max).nullable().optional());

const linkedinUrlSchema = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .url()
    .refine(
      (val) => {
        try {
          const parsed = new URL(val);
          return (
            (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
            (parsed.hostname === 'linkedin.com' || parsed.hostname.endsWith('.linkedin.com'))
          );
        } catch {
          return false;
        }
      },
      { message: 'Must be a valid linkedin.com URL' },
    )
    .nullable()
    .optional(),
);

/**
 * Discretionary contact fields stored sparsely in `user_contacts`.
 */
export const ContactsSchema = z
  .object({
    phone: optionalShortString(25),
    email: z.preprocess(emptyToNull, z.string().trim().email().max(120).nullable().optional()),
    linkedin_url: linkedinUrlSchema,
    instagram_handle: optionalShortString(60),
    telegram_handle: optionalShortString(60),
  })
  .optional();

/**
 * Individual travel leg / phase schema (e.g. Delhi -> Bengaluru Flight, Bengaluru -> Mysuru Bus).
 */
export const TravelPhaseInputSchema = z
  .object({
    from_location: z.string().trim().min(1, 'From location is required').max(80),
    to_location: z.string().trim().min(1, 'To location is required').max(80),
    mode: TravelModeEnum,
    transport_ref: optionalShortString(80),
    start_at: z.string().trim().min(1, 'Start date & time is required').max(50),
    end_at: z.string().trim().min(1, 'End date & time is required').max(50),
    collab_note: optionalShortString(140),
  })
  .refine(
    (phase) => {
      const start = Date.parse(phase.start_at);
      const end = Date.parse(phase.end_at);
      if (Number.isNaN(start) || Number.isNaN(end)) return false;
      return end > start;
    },
    { message: 'End date & time must be after start date & time', path: ['end_at'] },
  );

/**
 * `POST /api/travelers` request body schema.
 */
export const CreateTravelerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(60, 'Name must be 60 characters or fewer'),
  college: optionalShortString(80),
  origin_city: z.string().trim().min(1, 'Origin city is required').max(60),
  avatar_emoji: z.string().trim().min(1).max(16).default('🧑‍💻'),
  role: z.string().trim().min(1).max(30).default('SE'),
  mode: TravelModeEnum.default('TRAIN'),
  transport_ref: optionalShortString(80),
  journey_start_at: optionalShortString(50),
  boarding_at: optionalShortString(50),
  arrival_city: optionalShortString(40),
  arrival_at: optionalShortString(50),
  campus_eta: optionalShortString(50),
  collab_from: optionalShortString(50),
  collab_to: optionalShortString(50),
  phases: z.array(TravelPhaseInputSchema).min(1).max(6).optional(),
  status: TravelStatusEnum.default('PLANNING'),
  location_note: optionalShortString(140),
  free_to_meet: z.boolean().optional().default(false),
  contacts: ContactsSchema,
  initial_friend_id: z.string().trim().min(1).max(64).optional(),
  honeypot: z.string().max(0).optional().default(''),
});

/**
 * `PATCH /api/travelers/me` partial update payload grouped by normalized table.
 */
export const PatchTravelerSchema = z
  .object({
    profile: z
      .object({
        name: z.string().trim().min(1).max(60).optional(),
        college: optionalShortString(80),
        origin_city: z.string().trim().min(1).max(60).optional(),
        avatar_emoji: z.string().trim().min(1).max(16).optional(),
        role: z.string().trim().min(1).max(30).optional(),
      })
      .optional(),
    timeline: z
      .object({
        mode: TravelModeEnum.optional(),
        transport_ref: optionalShortString(80),
        journey_start_at: optionalShortString(50),
        boarding_at: optionalShortString(50),
        arrival_city: optionalShortString(40),
        arrival_at: optionalShortString(50),
        campus_eta: optionalShortString(50),
        collab_from: optionalShortString(50),
        collab_to: optionalShortString(50),
      })
      .optional(),
    phases: z.array(TravelPhaseInputSchema).min(1).max(6).optional(),
    live_state: z
      .object({
        status: TravelStatusEnum.optional(),
        location_note: optionalShortString(140),
        free_to_meet: z.boolean().optional(),
      })
      .optional(),
    contacts: ContactsSchema,
  })
  .refine(
    (data) => Boolean(data.profile || data.timeline || data.phases || data.live_state || data.contacts),
    { message: 'At least one section (profile, timeline, phases, live_state, or contacts) is required' },
  );

/**
 * `GET /api/travelers` query parameters schema.
 */
export const TravelersQuerySchema = z.object({
  origin: z.string().trim().max(60).optional(),
  college: z.string().trim().max(80).optional(),
  status: TravelStatusEnum.optional(),
  q: z.string().trim().max(80).optional(),
  friends_only: z
    .enum(['true', 'false', '1', '0'])
    .transform((v) => v === 'true' || v === '1')
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  offset: z.coerce.number().int().min(0).default(0),
});

/**
 * `POST /api/updates` request body schema.
 */
export const CreateUpdateSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Message is required')
    .max(160, 'Message must be 160 characters or fewer'),
  tag: UpdateTagEnum.default('GENERAL'),
  honeypot: z.string().max(0).optional().default(''),
});
