import { CreateUpdateSchema, type UpdatesResponse } from '@mysuru/shared';
import type { Context } from 'hono';
import { AppError, fromZodError } from '../lib/errors.js';
import type { AppVariables } from '../middleware/optionalSession.js';
import type { DatabaseService } from '../services/DatabaseService.js';
import type { ValidationService } from '../services/ValidationService.js';

/**
 * Thin orchestrator controller for the optional mini cohort status feed (`/api/updates`).
 */
export class UpdateController {
  private readonly db: DatabaseService;
  private readonly validation: ValidationService;

  /**
   * Creates an UpdateController with DatabaseService and ValidationService.
   *
   * @param db DatabaseService instance
   * @param validation ValidationService instance
   */
  constructor(db: DatabaseService, validation: ValidationService) {
    this.db = db;
    this.validation = validation;
  }

  /**
   * Handles `GET /api/updates`: returns recent cohort status updates.
   *
   * @param c Hono request context
   * @returns `200` JSON `UpdatesResponse`
   */
  public async listUpdates(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const items = await this.db.listStatusUpdates(30);
    const body: UpdatesResponse = { items };
    return c.json(body, 200);
  }

  /**
   * Handles `POST /api/updates`: validates message length and honeypot, then stores a status ping.
   *
   * @param c Hono request context with authenticated `userId`
   * @returns `201` JSON `{ ok: true }`
   */
  public async createUpdate(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const userId = c.get('userId');
    if (!userId) {
      throw new AppError('UNAUTHORIZED', 401, 'Valid mysuru_sid cookie required.');
    }

    const rawBody = await c.req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object') {
      throw new AppError('VALIDATION_ERROR', 400, 'Request body must be valid JSON.');
    }

    const parsed = CreateUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw fromZodError(parsed.error);
    }

    this.validation.assertHoneypotEmpty(parsed.data.honeypot);

    await this.db.insertStatusUpdate(
      crypto.randomUUID(),
      userId,
      parsed.data.message,
      parsed.data.tag,
      new Date().toISOString(),
    );

    return c.json({ ok: true }, 201);
  }
}
