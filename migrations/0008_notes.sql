-- Notes: articles that the owner writes. A draft is not public.
-- The app also creates this table at first run.
-- The migration is optional.
-- Local command: npm run db:migrate:local
-- Remote command: npm run db:migrate:remote

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  published_at TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_notes_slug ON notes (slug);
CREATE INDEX IF NOT EXISTS idx_notes_published ON notes (status, published_at DESC);
