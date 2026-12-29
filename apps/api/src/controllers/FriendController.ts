import type { FriendToggleResponse } from '@mysuru/shared';
import type { Context } from 'hono';
import { AppError } from '../lib/errors.js';
import type { AppVariables } from '../middleware/optionalSession.js';
import type { DatabaseService } from '../services/DatabaseService.js';

/**
 * Thin orchestrator controller for adding and removing peer friendships.
 */
export class FriendController {
  private readonly db: DatabaseService;

  /**
   * Creates a FriendController backed by `DatabaseService`.
   *
   * @param db DatabaseService instance
   */
  constructor(db: DatabaseService) {
    this.db = db;
  }

  /**
   * Handles `POST /api/friends/:friendId`: prevents self-friendships (`400`),
   * verifies target exists (`404`), prevents duplicates (`409`), and inserts edge (`201`).
   *
   * @param c Hono request context with authenticated `userId`
   * @returns `201` JSON `FriendToggleResponse`
   */
  public async addFriend(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const userId = c.get('userId');
    if (!userId) {
      throw new AppError('UNAUTHORIZED', 401, 'Valid mysuru_sid cookie required.');
    }

    const friendId = c.req.param('friendId');
    if (!friendId) {
      throw new AppError('VALIDATION_ERROR', 400, 'friendId parameter is required.');
    }

    if (userId === friendId) {
      throw new AppError('VALIDATION_ERROR', 400, 'You cannot add yourself as a friend.');
    }

    const exists = await this.db.userExists(friendId);
    if (!exists) {
      throw new AppError('NOT_FOUND', 404, 'Target traveler not found.');
    }

    const alreadyFriends = await this.db.friendshipExists(userId, friendId);
    if (alreadyFriends) {
      throw new AppError('CONFLICT', 409, 'Peer is already in your friends list.');
    }

    await this.db.addFriendship(userId, friendId, new Date().toISOString());

    const body: FriendToggleResponse = { friend_id: friendId, is_friend: true };
    return c.json(body, 201);
  }

  /**
   * Handles `DELETE /api/friends/:friendId`: removes an existing friendship (`200`)
   * or returns `404` if none existed.
   *
   * @param c Hono request context with authenticated `userId`
   * @returns `200` JSON `FriendToggleResponse`
   */
  public async removeFriend(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const userId = c.get('userId');
    if (!userId) {
      throw new AppError('UNAUTHORIZED', 401, 'Valid mysuru_sid cookie required.');
    }

    const friendId = c.req.param('friendId');
    if (!friendId) {
      throw new AppError('VALIDATION_ERROR', 400, 'friendId parameter is required.');
    }

    const changes = await this.db.removeFriendship(userId, friendId);
    if (changes === 0) {
      throw new AppError('NOT_FOUND', 404, 'Friendship not found.');
    }

    const body: FriendToggleResponse = { friend_id: friendId, is_friend: false };
    return c.json(body, 200);
  }
}
