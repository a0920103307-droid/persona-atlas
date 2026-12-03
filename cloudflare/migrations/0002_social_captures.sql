CREATE TABLE IF NOT EXISTS persona_social_captures (
  id TEXT PRIMARY KEY,
  delete_hash TEXT NOT NULL,
  platform TEXT NOT NULL,
  profile_url TEXT NOT NULL,
  handle TEXT NOT NULL,
  display_name TEXT NOT NULL,
  locale TEXT NOT NULL,
  posts_json TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS persona_social_capture_expiry_idx
  ON persona_social_captures(expires_at);

CREATE TABLE IF NOT EXISTS persona_social_analyses (
  capture_id TEXT PRIMARY KEY REFERENCES persona_social_captures(id),
  analysis_json TEXT NOT NULL,
  model TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
