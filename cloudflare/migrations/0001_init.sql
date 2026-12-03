CREATE TABLE IF NOT EXISTS persona_invites (
  token_hash TEXT PRIMARY KEY,
  manage_hash TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  relationship_type TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  consumed_at TEXT,
  revoked_at TEXT
);

CREATE TABLE IF NOT EXISTS persona_events (
  event_id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  session_id TEXT NOT NULL,
  locale TEXT NOT NULL,
  properties_json TEXT NOT NULL,
  synthetic INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS persona_events_name_idx
  ON persona_events(event_name, created_at);

CREATE TABLE IF NOT EXISTS persona_ai_daily (
  usage_day TEXT PRIMARY KEY,
  provider_calls INTEGER NOT NULL DEFAULT 0,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  estimated_cost_cny REAL NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS persona_ai_sessions (
  session_hash TEXT NOT NULL,
  usage_day TEXT NOT NULL,
  calls INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (session_hash, usage_day)
);

CREATE TABLE IF NOT EXISTS persona_ai_cache (
  cache_key TEXT PRIMARY KEY,
  narrative_json TEXT NOT NULL,
  model TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
