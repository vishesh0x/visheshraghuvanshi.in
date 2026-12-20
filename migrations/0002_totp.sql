-- TOTP two-factor authentication replaces email password reset.
-- The app applies the same changes itself on first use (see
-- src/lib/schema.ts), so running this migration is optional; it
-- exists for anyone who prefers explicit migrations.
-- Apply locally:  npm run db:migrate:local
-- Apply remote:   npm run db:migrate:remote

ALTER TABLE admin_users ADD COLUMN totp_secret TEXT;
ALTER TABLE admin_users ADD COLUMN totp_pending_secret TEXT;
ALTER TABLE admin_users ADD COLUMN totp_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE admin_users ADD COLUMN totp_enabled_at TEXT;
ALTER TABLE admin_users ADD COLUMN totp_last_counter INTEGER;

CREATE TABLE IF NOT EXISTS recovery_codes (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  used_at TEXT
);

CREATE TABLE IF NOT EXISTS pending_logins (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  user_agent TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_recovery_codes_admin
  ON recovery_codes (admin_id, used_at);

-- Email reset is gone. Recovery is recovery codes, or the manual
-- D1 reset documented in README.
DROP TABLE IF EXISTS password_resets;
