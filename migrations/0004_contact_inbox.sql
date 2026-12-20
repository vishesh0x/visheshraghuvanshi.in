-- The contact form stores messages for the dashboard inbox.
-- D1 stores the rate limit data.
-- The app creates the tables at the first run.
-- See ensureSchema in src/lib/schema.ts.
-- A database with the tables does not need this file.
-- The settings table stores social, contact, and legal settings.
-- The settings need no migration.
CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread'
    CHECK (status IN ('unread', 'read', 'archived')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS contact_attempts (
  id TEXT PRIMARY KEY,
  ip_hash TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  accepted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status
  ON contact_messages (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_attempts_lookup
  ON contact_attempts (ip_hash, created_at DESC);
