import {
  CreateTravelerSchema,
  PatchTravelerSchema,
  TravelersQuerySchema,
  type MeResponse,
  type TravelersResponse,
} from '@mysuru/shared';
import type { Context } from 'hono';
import { AppError, fromZodError } from '../lib/errors.js';
import type { AppVariables } from '../middleware/optionalSession.js';
import type { DatabaseService } from '../services/DatabaseService.js';
import type { FeedSortService } from '../services/FeedSortService.js';
import type { GeoService } from '../services/GeoService.js';
import type { SessionService } from '../services/SessionService.js';
import type { ValidationService } from '../services/ValidationService.js';

export interface ControllerDependencies {
  db: DatabaseService;
  session: SessionService;
  geo: GeoService;
  validation: ValidationService;
  feedSort: FeedSortService;
  cookieSecure: boolean;
}

/**
 * Thin orchestrator controller for traveler creation, profile retrieval, and public feed queries.
 */
export class TravelerController {
  private readonly deps: ControllerDependencies;

  /**
   * Creates a TravelerController with injected single-responsibility services.
   *
   * @param deps Service dependencies and cookie security flag
   */
  constructor(deps: ControllerDependencies) {
    this.deps = deps;
  }

  /**
   * Handles `POST /api/travelers`: validates payload, resolves coordinates, atomically
   * inserts into normalized tables, and attaches the `HttpOnly` `mysuru_sid` cookie.
   *
   * @param c Hono request context
   * @returns `201` JSON with the created traveler card
   */
  public async createTraveler(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const existingUserId = c.get('userId');
    if (existingUserId) {
      throw new AppError(
        'CONFLICT',
        409,
        'You already have an active status. Edit or delete your existing status instead.',
      );
    }

    const rawBody = await c.req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object') {
      throw new AppError('VALIDATION_ERROR', 400, 'Request body must be valid JSON.');
    }

    const parsed = CreateTravelerSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw fromZodError(parsed.error);
    }

    const payload = parsed.data;
    this.deps.validation.assertHoneypotEmpty(payload.honeypot);

    let includeInitialFriend = false;
    if (payload.initial_friend_id) {
      includeInitialFriend = await this.deps.db.userExists(payload.initial_friend_id);
    }

    const userId = crypto.randomUUID();
    const rawToken = this.deps.session.generateRawToken();
    const sessionTokenHash = await this.deps.session.hashToken(rawToken);
    const coords = this.deps.geo.resolveOriginCoords(payload.origin_city);
    const includeContacts = this.deps.validation.hasAnyContact(payload.contacts);
    const now = new Date().toISOString();

    await this.deps.db.createTravelerAtomic({
      userId,
      sessionTokenHash,
      now,
      payload,
      coords,
      includeContacts,
      includeInitialFriend,
    });

    this.deps.session.attachCookie(c, rawToken, this.deps.cookieSecure);

    const createdRow = await this.deps.db.getMeRow(userId);
    if (!createdRow) {
      throw new AppError('INTERNAL_ERROR', 500, 'Failed to load created traveler.');
    }

    const responseBody: MeResponse = {
      ...this.deps.feedSort.toProfileCard(createdRow),
      friend_ids: includeInitialFriend && payload.initial_friend_id ? [payload.initial_friend_id] : [],
    };

    return c.json(responseBody, 201);
  }

  /**
   * Handles `GET /api/me`: returns the authenticated user's profile card and friend IDs.
   *
   * @param c Hono request context with `userId` set by `requireSession`
   * @returns `200` JSON `MeResponse`
   */
  public async getMe(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const userId = c.get('userId');
    if (!userId) {
      throw new AppError('UNAUTHORIZED', 401, 'Valid mysuru_sid cookie required.');
    }

    const row = await this.deps.db.getMeRow(userId);
    if (!row) {
      throw new AppError('UNAUTHORIZED', 401, 'Valid mysuru_sid cookie required.');
    }

    const friendIds = await this.deps.db.getFriendIds(userId);
    const body: MeResponse = {
      ...this.deps.feedSort.toProfileCard(row),
      friend_ids: friendIds,
    };

    return c.json(body, 200);
  }

  /**
   * Handles `GET /api/travelers`: returns the paginated, friend-sorted public traveler feed.
   *
   * @param c Hono request context with optional `userId`
   * @returns `200` JSON `TravelersResponse`
   */
  public async listTravelers(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const queryParsed = TravelersQuerySchema.safeParse(c.req.query());
    if (!queryParsed.success) {
      throw fromZodError(queryParsed.error);
    }

    const filters = queryParsed.data;
    const viewerUserId = c.get('userId');
    const { rows, total } = await this.deps.db.getPublicTravelers(viewerUserId, filters);
    const items = rows.map((row) => this.deps.feedSort.toFeedItem(row));

    const body: TravelersResponse = {
      items,
      total,
      limit: filters.limit,
      offset: filters.offset,
      has_more: filters.offset + items.length < total,
    };

    return c.json(body, 200);
  }

  /**
   * Handles `PATCH /api/travelers/me`: validates partial subsets (`profile`, `timeline`,
   * `live_state`, `contacts`) and routes updates to the exact normalized domain tables.
   *
   * @param c Hono request context with authenticated `userId`
   * @returns `200` JSON updated `MeResponse`
   */
  public async patchMe(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const userId = c.get('userId');
    if (!userId) {
      throw new AppError('UNAUTHORIZED', 401, 'Valid mysuru_sid cookie required.');
    }

    const rawBody = await c.req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object') {
      throw new AppError('VALIDATION_ERROR', 400, 'Request body must be valid JSON.');
    }

    const parsed = PatchTravelerSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw fromZodError(parsed.error);
    }

    const patch = parsed.data;
    const coords = patch.profile?.origin_city
      ? this.deps.geo.resolveOriginCoords(patch.profile.origin_city)
      : null;
    const now = new Date().toISOString();

    await this.deps.db.patchTravelerPartial(userId, patch, coords, now);

    const updatedRow = await this.deps.db.getMeRow(userId);
    if (!updatedRow) {
      throw new AppError('NOT_FOUND', 404, 'Traveler profile not found.');
    }

    const friendIds = await this.deps.db.getFriendIds(userId);
    const body: MeResponse = {
      ...this.deps.feedSort.toProfileCard(updatedRow),
      friend_ids: friendIds,
    };

    return c.json(body, 200);
  }

  /**
   * Handles `DELETE /api/travelers/me`: deletes the authenticated traveler's status,
   * journey, and associated records, and clears the `mysuru_sid` session cookie.
   *
   * @param c Hono request context with authenticated `userId`
   * @returns `200` JSON `{ ok: true }`
   */
  public async deleteMe(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const userId = c.get('userId');
    if (!userId) {
      throw new AppError('UNAUTHORIZED', 401, 'Valid mysuru_sid cookie required.');
    }

    await this.deps.db.deleteTraveler(userId);
    const isSecure = new URL(c.req.url).protocol === 'https:';
    this.deps.session.clearCookie(c, isSecure);

    return c.json({ ok: true }, 200);
  }
}
