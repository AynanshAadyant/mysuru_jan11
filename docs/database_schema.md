# Normalized Database Schema — `mysuru-jan11`

Compatible with **Cloudflare D1 (SQLite)** and **PostgreSQL**.

## 1. Tables (7 Total)

```sql
-- 1. Core Auth & Session Root (Never exposed in public SELECTs)
CREATE TABLE users (
  id                  TEXT PRIMARY KEY,
  session_token_hash  TEXT UNIQUE NOT NULL,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

-- 2. Basic Identity (1:1 with users)
CREATE TABLE user_profiles (
  user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  college             TEXT,
  origin_city         TEXT NOT NULL,
  origin_lat          REAL,
  origin_lng          REAL,
  avatar_emoji        TEXT NOT NULL DEFAULT '🧑💻',
  role                TEXT NOT NULL DEFAULT 'SE',
  updated_at          TEXT NOT NULL
);

-- 3. Travel Timeline (1:1 with users)
CREATE TABLE travel_timelines (
  user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  mode                TEXT NOT NULL,
  transport_ref       TEXT,
  boarding_at         TEXT,
  arrival_city        TEXT,
  arrival_at          TEXT,
  campus_eta          TEXT,
  updated_at          TEXT NOT NULL
);

-- 4. Live State (1:1 with users — hot table)
CREATE TABLE live_states (
  user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  status              TEXT NOT NULL DEFAULT 'PLANNING',
  location_note       TEXT,
  free_to_meet        INTEGER NOT NULL DEFAULT 0,
  updated_at          TEXT NOT NULL
);

-- 5. Discretionary Contacts (1:1 sparse table)
CREATE TABLE user_contacts (
  user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone               TEXT,
  email               TEXT,
  linkedin_url        TEXT,
  instagram_handle    TEXT,
  telegram_handle     TEXT,
  updated_at          TEXT NOT NULL
);

-- 6. Friendships (M:N self-join on users)
CREATE TABLE friendships (
  user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at          TEXT NOT NULL,
  PRIMARY KEY (user_id, friend_id),
  CHECK (user_id != friend_id)
);

-- 7. Optional Mini Social Feed (1:N with users)
CREATE TABLE status_updates (
  id                  TEXT PRIMARY KEY,
  user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message             TEXT NOT NULL,
  tag                 TEXT NOT NULL DEFAULT 'GENERAL',
  created_at          TEXT NOT NULL
);

CREATE INDEX idx_profiles_origin_college ON user_profiles(origin_city, college);
CREATE INDEX idx_timelines_mode_ref ON travel_timelines(mode, transport_ref);
CREATE INDEX idx_live_states_status ON live_states(status, updated_at);
CREATE INDEX idx_friendships_user ON friendships(user_id);
CREATE INDEX idx_updates_created ON status_updates(created_at DESC);
```

## 2. Reference Friend-Sorted Public Feed Query

```sql
SELECT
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
LEFT JOIN friendships f       ON f.user_id = :me_id AND f.friend_id = p.user_id
ORDER BY is_friend DESC, s.updated_at DESC
LIMIT :limit OFFSET :offset;
```

## 3. Atomic Creation (`POST /api/travelers`)

Run inside one transaction / D1 `db.batch([...])`:

1. Insert into `users`
2. Insert into `user_profiles`
3. Insert into `travel_timelines`
4. Insert into `live_states`
5. *(Conditional)* Insert into `user_contacts` if ≥1 contact field is non-empty
6. *(Conditional)* Insert into `friendships` if `initial_friend_id` is supplied
