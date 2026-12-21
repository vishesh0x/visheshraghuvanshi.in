-- Trusted devices for the login lockout fix.
-- The app also creates this table at first run.
-- The migration is optional.
-- Local command: npm run db:migrate:local
-- Remote command: npm run db:migrate:remote

CREATE TABLE IF NOT EXISTS trusted_devices (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trusted_devices_admin ON trusted_devices (admin_id);
