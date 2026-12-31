import type {
  ContactsPayload,
  CreateTravelerInput,
  PatchTravelerInput,
  TravelStatus,
  UpdateTag,
} from '@mysuru/shared';
import type { DbAdapter, SqlStatement } from '../adapters/DbAdapter.js';
import type { ResolvedCoordinates } from './GeoService.js';
import type { JoinedTravelerRow } from './FeedSortService.js';

export interface CreateTravelerRecordInput {
  userId: string;
  sessionTokenHash: string;
  now: string;
  payload: CreateTravelerInput;
  coords: ResolvedCoordinates;
  includeContacts: boolean;
  includeInitialFriend: boolean;
}

export interface TravelerQueryFilters {
  origin?: string;
  college?: string;
  status?: TravelStatus;
  q?: string;
  friends_only?: boolean;
  limit: number;
  offset: number;
}

export interface StatusUpdateRow {
  id: string;
  user_id: string;
  name: string;
  avatar_emoji: string;
  status: TravelStatus;
  message: string;
  tag: UpdateTag;
  created_at: string;
}

interface TableDefinition {
  table: string;
  statements: SqlStatement[];
}

const TABLE_DEFINITIONS: TableDefinition[] = [
  {
    table: 'users',
    statements: [
      {
        sql: `CREATE TABLE IF NOT EXISTS users (
          id                  TEXT PRIMARY KEY,
          session_token_hash  TEXT UNIQUE NOT NULL,
          created_at          TEXT NOT NULL,
          updated_at          TEXT NOT NULL
        )`,
        params: [],
      },
    ],
  },
  {
    table: 'user_profiles',
    statements: [
      {
        sql: `CREATE TABLE IF NOT EXISTS user_profiles (
          user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          name                TEXT NOT NULL,
          college             TEXT,
          origin_city         TEXT NOT NULL,
          origin_lat          REAL,
          origin_lng          REAL,
          avatar_emoji        TEXT NOT NULL DEFAULT '🧑‍💻',
          role                TEXT NOT NULL DEFAULT 'SE',
          updated_at          TEXT NOT NULL
        )`,
        params: [],
      },
      {
        sql: 'CREATE INDEX IF NOT EXISTS idx_profiles_origin_college ON user_profiles(origin_city, college)',
        params: [],
      },
    ],
  },
  {
    table: 'travel_timelines',
    statements: [
      {
        sql: `CREATE TABLE IF NOT EXISTS travel_timelines (
          user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          mode                TEXT NOT NULL,
          transport_ref       TEXT,
          boarding_at         TEXT,
          arrival_city        TEXT,
          arrival_at          TEXT,
          campus_eta          TEXT,
          updated_at          TEXT NOT NULL
        )`,
        params: [],
      },
      {
        sql: 'CREATE INDEX IF NOT EXISTS idx_timelines_mode_ref ON travel_timelines(mode, transport_ref)',
        params: [],
      },
    ],
  },
  {
    table: 'live_states',
    statements: [
      {
        sql: `CREATE TABLE IF NOT EXISTS live_states (
          user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          status              TEXT NOT NULL DEFAULT 'PLANNING',
          location_note       TEXT,
          free_to_meet        INTEGER NOT NULL DEFAULT 0,
          updated_at          TEXT NOT NULL
        )`,
        params: [],
      },
      {
        sql: 'CREATE INDEX IF NOT EXISTS idx_live_states_status ON live_states(status, updated_at)',
        params: [],
      },
    ],
  },
  {
    table: 'user_contacts',
    statements: [
      {
        sql: `CREATE TABLE IF NOT EXISTS user_contacts (
          user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          phone               TEXT,
          email               TEXT,
          linkedin_url        TEXT,
          instagram_handle    TEXT,
          telegram_handle     TEXT,
          updated_at          TEXT NOT NULL
        )`,
        params: [],
      },
    ],
  },
  {
    table: 'friendships',
    statements: [
      {
        sql: `CREATE TABLE IF NOT EXISTS friendships (
          user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          friend_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at          TEXT NOT NULL,
          PRIMARY KEY (user_id, friend_id),
          CHECK (user_id != friend_id)
        )`,
        params: [],
      },
      {
        sql: 'CREATE INDEX IF NOT EXISTS idx_friendships_user ON friendships(user_id)',
        params: [],
      },
    ],
  },
  {
    table: 'status_updates',
    statements: [
      {
        sql: `CREATE TABLE IF NOT EXISTS status_updates (
          id                  TEXT PRIMARY KEY,
          user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          message             TEXT NOT NULL,
          tag                 TEXT NOT NULL DEFAULT 'GENERAL',
          created_at          TEXT NOT NULL
        )`,
        params: [],
      },
      {
        sql: 'CREATE INDEX IF NOT EXISTS idx_updates_created ON status_updates(created_at DESC)',
        params: [],
      },
    ],
  },
];

/**
 * Encapsulates all parameterized SQL operations across the 7 normalized tables.
 */
export class DatabaseService {
  private readonly db: DbAdapter;

  /**
   * Creates a DatabaseService backed by a `DbAdapter` (D1 or PostgreSQL).
   *
   * @param db Swappable `DbAdapter` instance
   */
  constructor(db: DbAdapter) {
    this.db = db;
  }

  /**
   * Verifies that the underlying database connection is reachable.
   */
  public async verifyConnection(): Promise<void> {
    await this.db.queryOne<{ ok: number }>('SELECT 1 AS ok');
  }

  /**
   * Checks whether a table exists by executing a lightweight `LIMIT 1` query.
   *
   * @param table Table name from `TABLE_DEFINITIONS`
   * @returns `true` if the table exists, `false` otherwise
   */
  private async tableExists(table: string): Promise<boolean> {
    try {
      await this.db.queryOne(`SELECT 1 FROM ${table} LIMIT 1`);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Creates any missing normalized tables and indexes.
   */
  public async ensureSchema(): Promise<void> {
    const missingStatements: SqlStatement[] = [];
    for (const def of TABLE_DEFINITIONS) {
      const exists = await this.tableExists(def.table);
      if (!exists) {
        missingStatements.push(...def.statements);
      }
    }
    if (missingStatements.length > 0) {
      await this.db.batch(missingStatements);
    }
  }

  /**
   * Resolves a user ID from a hashed `mysuru_sid` session token.
   *
   * @param tokenHash SHA-256 hex digest of the raw session token
   * @returns User ID string or `null` if not found
   */
  public async findUserIdByTokenHash(tokenHash: string): Promise<string | null> {
    const row = await this.db.queryOne<{ id: string }>(
      'SELECT id FROM users WHERE session_token_hash = ?',
      [tokenHash],
    );
    return row?.id ?? null;
  }

  /**
   * Checks whether a user row exists for a given ID.
   *
   * @param userId Target user ID
   * @returns `true` if the user exists
   */
  public async userExists(userId: string): Promise<boolean> {
    const row = await this.db.queryOne<{ id: string }>('SELECT id FROM users WHERE id = ?', [
      userId,
    ]);
    return row !== null;
  }

  /**
   * Atomically creates a traveler across `users`, `user_profiles`, `travel_timelines`,
   * `live_states`, and conditionally `user_contacts` and `friendships`.
   *
   * @param input Prepared creation record with hashed token and resolved coordinates
   */
  public async createTravelerAtomic(input: CreateTravelerRecordInput): Promise<void> {
    const { userId, sessionTokenHash, now, payload, coords, includeContacts, includeInitialFriend } =
      input;
    const statements: SqlStatement[] = [
      {
        sql: 'INSERT INTO users (id, session_token_hash, created_at, updated_at) VALUES (?, ?, ?, ?)',
        params: [userId, sessionTokenHash, now, now],
      },
      {
        sql: `INSERT INTO user_profiles
          (user_id, name, college, origin_city, origin_lat, origin_lng, avatar_emoji, role, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [
          userId,
          payload.name,
          payload.college ?? null,
          payload.origin_city,
          coords.lat,
          coords.lng,
          payload.avatar_emoji,
          payload.role,
          now,
        ],
      },
      {
        sql: `INSERT INTO travel_timelines
          (user_id, mode, transport_ref, boarding_at, arrival_city, arrival_at, campus_eta, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [
          userId,
          payload.mode,
          payload.transport_ref ?? null,
          payload.boarding_at ?? null,
          payload.arrival_city ?? null,
          payload.arrival_at ?? null,
          payload.campus_eta ?? null,
          now,
        ],
      },
      {
        sql: `INSERT INTO live_states
          (user_id, status, location_note, free_to_meet, updated_at)
          VALUES (?, ?, ?, ?, ?)`,
        params: [
          userId,
          payload.status,
          payload.location_note ?? null,
          payload.free_to_meet ? 1 : 0,
          now,
        ],
      },
    ];

    if (includeContacts && payload.contacts) {
      statements.push({
        sql: `INSERT INTO user_contacts
          (user_id, phone, email, linkedin_url, instagram_handle, telegram_handle, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
        params: [
          userId,
          payload.contacts.phone ?? null,
          payload.contacts.email ?? null,
          payload.contacts.linkedin_url ?? null,
          payload.contacts.instagram_handle ?? null,
          payload.contacts.telegram_handle ?? null,
          now,
        ],
      });
    }

    if (includeInitialFriend && payload.initial_friend_id) {
      statements.push({
        sql: 'INSERT INTO friendships (user_id, friend_id, created_at) VALUES (?, ?, ?)',
        params: [userId, payload.initial_friend_id, now],
      });
    }

    await this.db.batch(statements);
  }

  /**
   * Fetches the authenticated user's joined profile row (excluding `session_token_hash`).
   *
   * @param userId Authenticated user ID
   * @returns Joined traveler row or `null`
   */
  public async getMeRow(userId: string): Promise<JoinedTravelerRow | null> {
    return this.db.queryOne<JoinedTravelerRow>(
      `SELECT
        p.user_id AS id,
        p.name, p.college, p.origin_city, p.origin_lat, p.origin_lng, p.avatar_emoji, p.role,
        t.mode, t.transport_ref, t.boarding_at, t.arrival_city, t.arrival_at, t.campus_eta,
        s.status, s.location_note, s.free_to_meet, s.updated_at AS status_updated_at,
        c.phone, c.email, c.linkedin_url, c.instagram_handle, c.telegram_handle
      FROM user_profiles p
      INNER JOIN travel_timelines t ON t.user_id = p.user_id
      INNER JOIN live_states s      ON s.user_id = p.user_id
      LEFT JOIN user_contacts c     ON c.user_id = p.user_id
      WHERE p.user_id = ?`,
      [userId],
    );
  }

  /**
   * Lists all friend IDs belonging to a user.
   *
   * @param userId Authenticated user ID
   * @returns Array of friend user IDs
   */
  public async getFriendIds(userId: string): Promise<string[]> {
    const rows = await this.db.query<{ friend_id: string }>(
      'SELECT friend_id FROM friendships WHERE user_id = ? ORDER BY created_at DESC',
      [userId],
    );
    return rows.map((r) => r.friend_id);
  }

  /**
   * Queries the public traveler feed sorted by friend status first, then `updated_at DESC`,
   * with optional filters and pagination (`limit` & `offset`).
   *
   * @param viewerUserId Optional authenticated viewer ID for `is_friend` pinning
   * @param filters Query filters and pagination bounds
   * @returns Paginated rows and total matching count
   */
  public async getPublicTravelers(
    viewerUserId: string | null,
    filters: TravelerQueryFilters,
  ): Promise<{ rows: JoinedTravelerRow[]; total: number }> {
    const conditions: string[] = [];
    const filterParams: unknown[] = [];

    if (filters.origin) {
      conditions.push('LOWER(p.origin_city) LIKE ?');
      filterParams.push(`%${filters.origin.toLowerCase()}%`);
    }
    if (filters.college) {
      conditions.push('LOWER(COALESCE(p.college, \'\')) LIKE ?');
      filterParams.push(`%${filters.college.toLowerCase()}%`);
    }
    if (filters.status) {
      conditions.push('s.status = ?');
      filterParams.push(filters.status);
    }
    if (filters.q) {
      const pattern = `%${filters.q.toLowerCase()}%`;
      conditions.push(
        `(LOWER(p.name) LIKE ? OR LOWER(COALESCE(p.college, '')) LIKE ? OR LOWER(p.origin_city) LIKE ? OR LOWER(COALESCE(t.transport_ref, '')) LIKE ?)`,
      );
      filterParams.push(pattern, pattern, pattern, pattern);
    }
    if (filters.friends_only) {
      if (!viewerUserId) {
        return { rows: [], total: 0 };
      }
      conditions.push('f.friend_id IS NOT NULL');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const meIdParam = viewerUserId ?? '';

    const countRow = await this.db.queryOne<{ total: number | string }>(
      `SELECT COUNT(*) AS total
       FROM user_profiles p
       INNER JOIN travel_timelines t ON t.user_id = p.user_id
       INNER JOIN live_states s      ON s.user_id = p.user_id
       LEFT JOIN friendships f       ON f.user_id = ? AND f.friend_id = p.user_id
       ${whereClause}`,
      [meIdParam, ...filterParams],
    );

    const rows = await this.db.query<JoinedTravelerRow>(
      `SELECT
        p.user_id AS id,
        p.name, p.college, p.origin_city, p.origin_lat, p.origin_lng, p.avatar_emoji, p.role,
        t.mode, t.transport_ref, t.boarding_at, t.arrival_city, t.arrival_at, t.campus_eta,
        s.status, s.location_note, s.free_to_meet, s.updated_at AS status_updated_at,
        c.phone, c.email, c.linkedin_url, c.instagram_handle, c.telegram_handle,
        CASE WHEN f.friend_id IS NOT NULL THEN 1 ELSE 0 END AS is_friend
      FROM user_profiles p
      INNER JOIN travel_timelines t ON t.user_id = p.user_id
      INNER JOIN live_states s      ON s.user_id = p.user_id
      LEFT JOIN user_contacts c     ON c.user_id = p.user_id
      LEFT JOIN friendships f       ON f.user_id = ? AND f.friend_id = p.user_id
      ${whereClause}
      ORDER BY is_friend DESC, s.updated_at DESC
      LIMIT ? OFFSET ?`,
      [meIdParam, ...filterParams, filters.limit, filters.offset],
    );

    return {
      rows,
      total: Number(countRow?.total ?? 0),
    };
  }

  /**
   * Routes partial traveler updates to the exact normalized domain tables (`user_profiles`,
   * `travel_timelines`, `live_states`, `user_contacts`).
   *
   * @param userId Authenticated user ID
   * @param patch Validated partial update payload
   * @param coords Resolved coordinates if `profile.origin_city` changed
   * @param now ISO timestamp
   */
  public async patchTravelerPartial(
    userId: string,
    patch: PatchTravelerInput,
    coords: ResolvedCoordinates | null,
    now: string,
  ): Promise<void> {
    const statements: SqlStatement[] = [];

    if (patch.profile) {
      const sets: string[] = ['updated_at = ?'];
      const params: unknown[] = [now];
      if (patch.profile.name !== undefined) {
        sets.push('name = ?');
        params.push(patch.profile.name);
      }
      if (patch.profile.college !== undefined) {
        sets.push('college = ?');
        params.push(patch.profile.college);
      }
      if (patch.profile.origin_city !== undefined) {
        sets.push('origin_city = ?', 'origin_lat = ?', 'origin_lng = ?');
        params.push(patch.profile.origin_city, coords?.lat ?? null, coords?.lng ?? null);
      }
      if (patch.profile.avatar_emoji !== undefined) {
        sets.push('avatar_emoji = ?');
        params.push(patch.profile.avatar_emoji);
      }
      if (patch.profile.role !== undefined) {
        sets.push('role = ?');
        params.push(patch.profile.role);
      }
      params.push(userId);
      statements.push({
        sql: `UPDATE user_profiles SET ${sets.join(', ')} WHERE user_id = ?`,
        params,
      });
    }

    if (patch.timeline) {
      const sets: string[] = ['updated_at = ?'];
      const params: unknown[] = [now];
      if (patch.timeline.mode !== undefined) {
        sets.push('mode = ?');
        params.push(patch.timeline.mode);
      }
      if (patch.timeline.transport_ref !== undefined) {
        sets.push('transport_ref = ?');
        params.push(patch.timeline.transport_ref);
      }
      if (patch.timeline.boarding_at !== undefined) {
        sets.push('boarding_at = ?');
        params.push(patch.timeline.boarding_at);
      }
      if (patch.timeline.arrival_city !== undefined) {
        sets.push('arrival_city = ?');
        params.push(patch.timeline.arrival_city);
      }
      if (patch.timeline.arrival_at !== undefined) {
        sets.push('arrival_at = ?');
        params.push(patch.timeline.arrival_at);
      }
      if (patch.timeline.campus_eta !== undefined) {
        sets.push('campus_eta = ?');
        params.push(patch.timeline.campus_eta);
      }
      params.push(userId);
      statements.push({
        sql: `UPDATE travel_timelines SET ${sets.join(', ')} WHERE user_id = ?`,
        params,
      });
    }

    if (patch.live_state) {
      const sets: string[] = ['updated_at = ?'];
      const params: unknown[] = [now];
      if (patch.live_state.status !== undefined) {
        sets.push('status = ?');
        params.push(patch.live_state.status);
      }
      if (patch.live_state.location_note !== undefined) {
        sets.push('location_note = ?');
        params.push(patch.live_state.location_note);
      }
      if (patch.live_state.free_to_meet !== undefined) {
        sets.push('free_to_meet = ?');
        params.push(patch.live_state.free_to_meet ? 1 : 0);
      }
      params.push(userId);
      statements.push({
        sql: `UPDATE live_states SET ${sets.join(', ')} WHERE user_id = ?`,
        params,
      });
    }

    if (patch.contacts) {
      statements.push(this.buildUpsertContactsStatement(userId, patch.contacts, now));
    }

    await this.db.batch(statements);
  }

  /**
   * Builds an atomic upsert statement for the sparse `user_contacts` table.
   *
   * @param userId Target user ID
   * @param contacts Contact fields
   * @param now ISO timestamp
   * @returns Parameterized SQL statement
   */
  private buildUpsertContactsStatement(
    userId: string,
    contacts: ContactsPayload,
    now: string,
  ): SqlStatement {
    return {
      sql: `INSERT INTO user_contacts
        (user_id, phone, email, linkedin_url, instagram_handle, telegram_handle, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          phone = excluded.phone,
          email = excluded.email,
          linkedin_url = excluded.linkedin_url,
          instagram_handle = excluded.instagram_handle,
          telegram_handle = excluded.telegram_handle,
          updated_at = excluded.updated_at`,
      params: [
        userId,
        contacts.phone ?? null,
        contacts.email ?? null,
        contacts.linkedin_url ?? null,
        contacts.instagram_handle ?? null,
        contacts.telegram_handle ?? null,
        now,
      ],
    };
  }

  /**
   * Checks whether a friendship already exists between `userId` and `friendId`.
   *
   * @param userId Viewer user ID
   * @param friendId Target friend ID
   * @returns `true` if the friendship row exists
   */
  public async friendshipExists(userId: string, friendId: string): Promise<boolean> {
    const row = await this.db.queryOne<{ friend_id: string }>(
      'SELECT friend_id FROM friendships WHERE user_id = ? AND friend_id = ?',
      [userId, friendId],
    );
    return row !== null;
  }

  /**
   * Inserts a friendship edge from `userId` to `friendId`.
   *
   * @param userId Authenticated user ID
   * @param friendId Target friend user ID
   * @param now ISO timestamp
   */
  public async addFriendship(userId: string, friendId: string, now: string): Promise<void> {
    await this.db.execute(
      'INSERT INTO friendships (user_id, friend_id, created_at) VALUES (?, ?, ?)',
      [userId, friendId, now],
    );
  }

  /**
   * Removes a friendship edge from `userId` to `friendId`.
   *
   * @param userId Authenticated user ID
   * @param friendId Target friend user ID
   * @returns Number of deleted rows (`0` or `1`)
   */
  public async removeFriendship(userId: string, friendId: string): Promise<number> {
    const res = await this.db.execute(
      'DELETE FROM friendships WHERE user_id = ? AND friend_id = ?',
      [userId, friendId],
    );
    return res.changes;
  }

  /**
   * Lists recent cohort status updates joined with author display info.
   *
   * @param limit Maximum number of updates to return
   * @returns Array of status update rows ordered newest-first
   */
  public async listStatusUpdates(limit = 30): Promise<StatusUpdateRow[]> {
    return this.db.query<StatusUpdateRow>(
      `SELECT
        u.id, u.user_id, p.name, p.avatar_emoji, s.status, u.message, u.tag, u.created_at
      FROM status_updates u
      INNER JOIN user_profiles p ON p.user_id = u.user_id
      INNER JOIN live_states s   ON s.user_id = u.user_id
      ORDER BY u.created_at DESC
      LIMIT ?`,
      [limit],
    );
  }

  /**
   * Inserts a new mini status feed update for an authenticated user.
   *
   * @param id Generated update UUID
   * @param userId Authenticated author ID
   * @param message Short status message (<= 160 chars)
   * @param tag Update category tag
   * @param now ISO timestamp
   */
  public async insertStatusUpdate(
    id: string,
    userId: string,
    message: string,
    tag: UpdateTag,
    now: string,
  ): Promise<void> {
    await this.db.execute(
      'INSERT INTO status_updates (id, user_id, message, tag, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, userId, message, tag, now],
    );
  }
}
