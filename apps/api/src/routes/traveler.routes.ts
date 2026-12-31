import { Hono } from 'hono';
import type { TravelerController } from '../controllers/TravelerController.js';
import { optionalSession, type AppVariables } from '../middleware/optionalSession.js';
import { requireSession } from '../middleware/requireSession.js';
import type { DatabaseService } from '../services/DatabaseService.js';
import type { SessionService } from '../services/SessionService.js';

/**
 * Registers traveler endpoints (`/api/me`, `/api/travelers`) on a Hono router.
 *
 * @param controller TravelerController orchestrator
 * @param db DatabaseService instance for session middleware
 * @param session SessionService instance for cookie extraction
 * @returns Configured Hono router
 */
export function createTravelerRoutes(
  controller: TravelerController,
  db: DatabaseService,
  session: SessionService,
): Hono<{ Variables: AppVariables }> {
  const router = new Hono<{ Variables: AppVariables }>();

  router.get('/me', requireSession(db, session), (c) => controller.getMe(c));
  router.get('/travelers', optionalSession(db, session), (c) => controller.listTravelers(c));
  router.post('/travelers', optionalSession(db, session), (c) => controller.createTraveler(c));
  router.patch('/travelers/me', requireSession(db, session), (c) => controller.patchMe(c));
  router.delete('/travelers/me', requireSession(db, session), (c) => controller.deleteMe(c));

  return router;
}
