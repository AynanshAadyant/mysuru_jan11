-- v1 Migration: Multi-phase travel legs & collaboration timings
ALTER TABLE travel_timelines ADD COLUMN journey_start_at TEXT;
ALTER TABLE travel_timelines ADD COLUMN collab_from TEXT;
ALTER TABLE travel_timelines ADD COLUMN collab_to TEXT;

CREATE TABLE IF NOT EXISTS travel_phases (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phase_order     INTEGER NOT NULL,
  from_location   TEXT NOT NULL,
  to_location     TEXT NOT NULL,
  mode            TEXT NOT NULL,
  transport_ref   TEXT,
  start_at        TEXT NOT NULL,
  end_at          TEXT NOT NULL,
  collab_note     TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_travel_phases_user_order ON travel_phases(user_id, phase_order);
