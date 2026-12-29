import type { MiddlewareHandler } from 'hono';
import type { DatabaseService } from '../services/DatabaseService.js';
import type { SessionService } from '../services/SessionService.js';

export interface AppVariables {
  userId: string | null;
}

/**
 * Middleware that resolves `userId` from the `mysuru_sid` cookie when present,
 * setting `userId = null` if absent or invalid without blocking public routes.
 *
 * @param db DatabaseService instance
 * @param session SessionService instance
 * @returns Hono middleware handler
 */
export function optionalSession(
  db: DatabaseService,
  session: SessionService,
): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (c, next) => {
    const rawToken = session.extractCookie(c);
    if (!rawToken) {
      c.set('userId', null);
      await next();
      return;
    }

    const tokenHash = await session.hashToken(rawToken);
    const userId = await db.findUserIdByTokenHash(tokenHash);
    c.set('userId', userId);
    await next();
  };
}
