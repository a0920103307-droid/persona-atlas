CREATE TABLE IF NOT EXISTS persona_social_pair_invites (
  token TEXT PRIMARY KEY,
  owner_capture_id TEXT NOT NULL REFERENCES persona_social_captures(id),
  created_at TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS persona_social_pair_invite_expiry_idx
  ON persona_social_pair_invites(expires_at);
