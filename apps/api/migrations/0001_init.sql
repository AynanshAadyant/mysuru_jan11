-- 1. Core Auth & Session Root (Never exposed in public SELECTs)
CREATE TABLE IF NOT EXISTS users (
  id                  TEXT PRIMARY KEY,
  session_token_hash  TEXT UNIQUE NOT NULL,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

-- 2. Basic Identity (1:1 with users)
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  college             TEXT,
  origin_city         TEXT NOT NULL,
  origin_lat          REAL,
  origin_lng          REAL,
  avatar_emoji        TEXT NOT NULL DEFAULT '🧑‍💻',
  role                TEXT NOT NULL DEFAULT 'SE',
  updated_at          TEXT NOT NULL
);

-- 3. Travel Timeline (1:1 with users)
CREATE TABLE IF NOT EXISTS travel_timelines (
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
CREATE TABLE IF NOT EXISTS live_states (
  user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  status              TEXT NOT NULL DEFAULT 'PLANNING',
  location_note       TEXT,
  free_to_meet        INTEGER NOT NULL DEFAULT 0,
  updated_at          TEXT NOT NULL
);

-- 5. Discretionary Contacts (1:1 sparse table)
CREATE TABLE IF NOT EXISTS user_contacts (
  user_id             TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone               TEXT,
  email               TEXT,
  linkedin_url        TEXT,
  instagram_handle    TEXT,
  telegram_handle     TEXT,
  updated_at          TEXT NOT NULL
);

-- 6. Friendships (M:N self-join on users)
CREATE TABLE IF NOT EXISTS friendships (
  user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at          TEXT NOT NULL,
  PRIMARY KEY (user_id, friend_id),
  CHECK (user_id != friend_id)
);

-- 7. Optional Mini Social Feed (1:N with users)
CREATE TABLE IF NOT EXISTS status_updates (
  id                  TEXT PRIMARY KEY,
  user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message             TEXT NOT NULL,
  tag                 TEXT NOT NULL DEFAULT 'GENERAL',
  created_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_profiles_origin_college ON user_profiles(origin_city, college);
CREATE INDEX IF NOT EXISTS idx_timelines_mode_ref ON travel_timelines(mode, transport_ref);
CREATE INDEX IF NOT EXISTS idx_live_states_status ON live_states(status, updated_at);
CREATE INDEX IF NOT EXISTS idx_friendships_user ON friendships(user_id);
CREATE INDEX IF NOT EXISTS idx_updates_created ON status_updates(created_at DESC);
