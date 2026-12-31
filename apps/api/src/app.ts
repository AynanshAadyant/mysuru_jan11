import { Hono } from 'hono';
import type { DbAdapter } from './adapters/DbAdapter.js';
import { FriendController } from './controllers/FriendController.js';
import { TravelerController } from './controllers/TravelerController.js';
import { UpdateController } from './controllers/UpdateController.js';
import { AppError } from './lib/errors.js';
import type { AppVariables } from './middleware/optionalSession.js';
import {
  InMemoryRateLimiter,
  rateLimitMiddleware,
  type RateLimiter,
} from './middleware/rateLimit.js';
import { createFriendRoutes } from './routes/friend.routes.js';
import { createTravelerRoutes } from './routes/traveler.routes.js';
import { createUpdateRoutes } from './routes/update.routes.js';
import { DatabaseService } from './services/DatabaseService.js';
import { FeedSortService } from './services/FeedSortService.js';
import { GeoService } from './services/GeoService.js';
import { SessionService } from './services/SessionService.js';
import { ValidationService } from './services/ValidationService.js';

export interface AppConfig {
  cookieSecure: boolean;
  rateLimiter?: RateLimiter;
  createRateLimiter?: RateLimiter;
  readRateLimiter?: RateLimiter;
}

/**
 * Builds the configured Hono application with injected `DbAdapter` and error handler.
 *
 * @param dbAdapter Swappable `DbAdapter` (D1 or PostgreSQL)
 * @param config Runtime configuration options
 * @returns Configured Hono app instance
 */
export function createApp(
  dbAdapter: DbAdapter,
  config: AppConfig = { cookieSecure: true },
): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>();

  const db = new DatabaseService(dbAdapter);
  const session = new SessionService();
  const geo = new GeoService();
  const validation = new ValidationService();
  const feedSort = new FeedSortService();

  const travelerController = new TravelerController({
    db,
    session,
    geo,
    validation,
    feedSort,
    cookieSecure: config.cookieSecure,
  });
  const friendController = new FriendController(db);
  const updateController = new UpdateController(db, validation);

  const createLimiter =
    config.createRateLimiter ?? config.rateLimiter ?? new InMemoryRateLimiter(5, 15 * 60_000);
  const writeLimiter = config.rateLimiter ?? new InMemoryRateLimiter(30, 60_000);
  const readLimiter = config.readRateLimiter ?? new InMemoryRateLimiter(120, 60_000);

  const createMiddleware = rateLimitMiddleware(createLimiter, { keyPrefix: 'create' });
  const writeMiddleware = rateLimitMiddleware(writeLimiter, { keyPrefix: 'write' });
  const readMiddleware = rateLimitMiddleware(readLimiter, { keyPrefix: 'read' });

  app.use('/api/travelers', async (c, next) => {
    if (c.req.method === 'POST') return createMiddleware(c, next);
    if (c.req.method === 'GET') return readMiddleware(c, next);
    await next();
  });
  app.use('/api/me', async (c, next) => {
    if (c.req.method === 'GET') return readMiddleware(c, next);
    await next();
  });
  app.use('/api/travelers/me', writeMiddleware);
  app.use('/api/friends/*', writeMiddleware);
  app.use('/api/updates', async (c, next) => {
    if (c.req.method === 'POST') return writeMiddleware(c, next);
    if (c.req.method === 'GET') return readMiddleware(c, next);
    await next();
  });

  app.get('/api/health', (c) => c.json({ ok: true }));
  app.route('/api', createTravelerRoutes(travelerController, db, session));
  app.route('/api', createFriendRoutes(friendController, db, session));
  app.route('/api', createUpdateRoutes(updateController, db, session));

  app.onError((err, c) => {
    if (err instanceof AppError) {
      return c.json(err.toJSON(), err.status as 400 | 401 | 404 | 409 | 429 | 500);
    }
    console.error('Unhandled API error:', err);
    return c.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred.',
        },
      },
      500,
    );
  });

  return app;
}
