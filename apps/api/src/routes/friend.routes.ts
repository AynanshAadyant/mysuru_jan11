import { Hono } from 'hono';
import type { FriendController } from '../controllers/FriendController.js';
import type { AppVariables } from '../middleware/optionalSession.js';
import { requireSession } from '../middleware/requireSession.js';
import type { DatabaseService } from '../services/DatabaseService.js';
import type { SessionService } from '../services/SessionService.js';

/**
 * Registers friendship endpoints (`/api/friends/:friendId`) on a Hono router.
 *
 * @param controller FriendController orchestrator
 * @param db DatabaseService instance for session middleware
 * @param session SessionService instance for cookie extraction
 * @returns Configured Hono router
 */
export function createFriendRoutes(
  controller: FriendController,
  db: DatabaseService,
  session: SessionService,
): Hono<{ Variables: AppVariables }> {
  const router = new Hono<{ Variables: AppVariables }>();

  router.post('/friends/:friendId', requireSession(db, session), (c) => controller.addFriend(c));
  router.delete('/friends/:friendId', requireSession(db, session), (c) =>
    controller.removeFriend(c),
  );

  return router;
}
