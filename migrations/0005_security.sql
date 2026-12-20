-- Security audit fixes.
-- The app also adds these columns at first run.
-- The migration is optional.
-- Local command: npm run db:migrate:local
-- Remote command: npm run db:migrate:remote

ALTER TABLE admin_users ADD COLUMN password_kdf TEXT;
ALTER TABLE admin_users ADD COLUMN totp_pending_expires_at TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_singleton
  ON admin_users ((1));
CREATE INDEX IF NOT EXISTS idx_login_attempts_email
  ON login_attempts (email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_attempts_email
  ON contact_attempts (email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_attempts_time
  ON contact_attempts (created_at DESC);
