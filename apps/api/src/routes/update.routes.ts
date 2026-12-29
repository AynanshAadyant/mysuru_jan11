import { Hono } from 'hono';
import type { UpdateController } from '../controllers/UpdateController.js';
import type { AppVariables } from '../middleware/optionalSession.js';
import { requireSession } from '../middleware/requireSession.js';
import type { DatabaseService } from '../services/DatabaseService.js';
import type { SessionService } from '../services/SessionService.js';

/**
 * Registers status feed endpoints (`/api/updates`) on a Hono router.
 *
 * @param controller UpdateController orchestrator
 * @param db DatabaseService instance for session middleware
 * @param session SessionService instance for cookie extraction
 * @returns Configured Hono router
 */
export function createUpdateRoutes(
  controller: UpdateController,
  db: DatabaseService,
  session: SessionService,
): Hono<{ Variables: AppVariables }> {
  const router = new Hono<{ Variables: AppVariables }>();

  router.get('/updates', (c) => controller.listUpdates(c));
  router.post('/updates', requireSession(db, session), (c) => controller.createUpdate(c));

  return router;
}
