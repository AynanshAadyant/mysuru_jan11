import type { MiddlewareHandler } from 'hono';
import { AppError } from '../lib/errors.js';
import type { DatabaseService } from '../services/DatabaseService.js';
import type { SessionService } from '../services/SessionService.js';
import type { AppVariables } from './optionalSession.js';

/**
 * Middleware that enforces a valid `mysuru_sid` cookie, throwing `401 UNAUTHORIZED`
 * when missing or unrecognized.
 *
 * @param db DatabaseService instance
 * @param session SessionService instance
 * @returns Hono middleware handler
 */
export function requireSession(
  db: DatabaseService,
  session: SessionService,
): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (c, next) => {
    const rawToken = session.extractCookie(c);
    if (!rawToken) {
      throw new AppError('UNAUTHORIZED', 401, 'Valid mysuru_sid cookie required.');
    }

    const tokenHash = await session.hashToken(rawToken);
    const userId = await db.findUserIdByTokenHash(tokenHash);
    if (!userId) {
      throw new AppError('UNAUTHORIZED', 401, 'Valid mysuru_sid cookie required.');
    }

    c.set('userId', userId);
    await next();
  };
}
