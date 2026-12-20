/**
 * Database schema.
 *
 * The files in migrations/ mirror these statements for anyone who
 * prefers running migrations explicitly. The app also runs them
 * itself on first use (CREATE TABLE IF NOT EXISTS, plus ADD COLUMN
 * for columns added after first release), so importing the repo into
 * Cloudflare with a fresh empty D1 database just works, and an older
 * database gains new columns without a manual step. Keep the two in
 * sync when adding tables or columns.
 */

export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS settings (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL,
     is_demo INTEGER NOT NULL DEFAULT 0,
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS life_items (
     id TEXT PRIMARY KEY,
     title TEXT NOT NULL,
     horizon TEXT NOT NULL DEFAULT 'lifetime'
       CHECK (horizon IN ('this_year', 'next_years', 'lifetime')),
     status TEXT NOT NULL DEFAULT 'dreaming'
       CHECK (status IN ('dreaming', 'in_progress', 'done')),
     next_rung TEXT NOT NULL DEFAULT '',
     ladder TEXT NOT NULL DEFAULT '[]',
     target_date TEXT,
     done_date TEXT,
     proof_note TEXT NOT NULL DEFAULT '',
     plan_notes TEXT NOT NULL DEFAULT '',
     cover_image_key TEXT,
     cover_image_alt TEXT NOT NULL DEFAULT '',
     proof_image_key TEXT,
     proof_image_alt TEXT NOT NULL DEFAULT '',
     sort_order INTEGER NOT NULL DEFAULT 0,
     is_demo INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS books (
     id TEXT PRIMARY KEY,
     title TEXT NOT NULL,
     author TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'want'
       CHECK (status IN ('reading', 'finished', 'want')),
     progress_percent INTEGER NOT NULL DEFAULT 0
       CHECK (progress_percent BETWEEN 0 AND 100),
     rating INTEGER CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
     note TEXT NOT NULL DEFAULT '',
     favourite INTEGER NOT NULL DEFAULT 0,
     started_at TEXT,
     finished_at TEXT,
     cover_image_key TEXT,
     cover_image_alt TEXT NOT NULL DEFAULT '',
     sort_order INTEGER NOT NULL DEFAULT 0,
     is_demo INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS drawings (
     id TEXT PRIMARY KEY,
     title TEXT NOT NULL DEFAULT '',
     note TEXT NOT NULL DEFAULT '',
     image_key TEXT,
     image_alt TEXT NOT NULL DEFAULT '',
     drawn_date TEXT,
     sort_order INTEGER NOT NULL DEFAULT 0,
     is_demo INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS milestones (
     id TEXT PRIMARY KEY,
     title TEXT NOT NULL,
     note TEXT NOT NULL DEFAULT '',
     date TEXT NOT NULL,
     category TEXT NOT NULL DEFAULT '',
     image_key TEXT,
     image_alt TEXT NOT NULL DEFAULT '',
     sort_order INTEGER NOT NULL DEFAULT 0,
     is_demo INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS admin_users (
     id TEXT PRIMARY KEY,
     email TEXT NOT NULL UNIQUE,
     password_hash TEXT NOT NULL,
     password_salt TEXT NOT NULL,
     password_iterations INTEGER NOT NULL,
     totp_secret TEXT,
     totp_pending_secret TEXT,
     totp_enabled INTEGER NOT NULL DEFAULT 0,
     totp_enabled_at TEXT,
     totp_last_counter INTEGER,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     id TEXT PRIMARY KEY,
     admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     last_seen_at TEXT NOT NULL,
     user_agent TEXT NOT NULL DEFAULT '',
     ip TEXT NOT NULL DEFAULT ''
   )`,
  // Single-use recovery codes for TOTP, stored only as hashes.
  `CREATE TABLE IF NOT EXISTS recovery_codes (
     id TEXT PRIMARY KEY,
     admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
     code_hash TEXT NOT NULL UNIQUE,
     created_at TEXT NOT NULL,
     used_at TEXT
   )`,
  // Password passed, waiting for the TOTP code. The id is the SHA-256
  // hash of the pending-login cookie token; this row alone never
  // grants a session.
  `CREATE TABLE IF NOT EXISTS pending_logins (
     id TEXT PRIMARY KEY,
     admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
     attempts INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     user_agent TEXT NOT NULL DEFAULT '',
     ip TEXT NOT NULL DEFAULT ''
   )`,
  // Messages from the public contact form, read in /admin/inbox.
  // is_demo marks the one sample message seeded for forkers, which
  // clear-demo removes like every other demo row.
  `CREATE TABLE IF NOT EXISTS contact_messages (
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
   )`,
  // Contact form attempts for rate limiting. Only a SHA-256 hash of
  // the IP address is stored, and old rows are pruned on write.
  `CREATE TABLE IF NOT EXISTS contact_attempts (
     id TEXT PRIMARY KEY,
     ip_hash TEXT NOT NULL DEFAULT '',
     email TEXT NOT NULL DEFAULT '',
     accepted INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS login_attempts (
     id TEXT PRIMARY KEY,
     email TEXT NOT NULL,
     ip TEXT NOT NULL DEFAULT '',
     success INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_life_items_order
     ON life_items (horizon, sort_order, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_books_status ON books (status, sort_order)`,
  `CREATE INDEX IF NOT EXISTS idx_drawings_date ON drawings (drawn_date DESC, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_milestones_date ON milestones (date DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_admin ON sessions (admin_id)`,
  `CREATE INDEX IF NOT EXISTS idx_login_attempts_lookup
     ON login_attempts (email, ip, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_recovery_codes_admin
     ON recovery_codes (admin_id, used_at)`,
  `CREATE INDEX IF NOT EXISTS idx_contact_messages_status
     ON contact_messages (status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_contact_attempts_lookup
     ON contact_attempts (ip_hash, created_at DESC)`
];

/** Columns added after first release, applied to older databases. */
const ADDED_COLUMNS: { table: string; column: string; definition: string }[] = [
  { table: 'admin_users', column: 'totp_secret', definition: 'TEXT' },
  { table: 'admin_users', column: 'totp_pending_secret', definition: 'TEXT' },
  {
    table: 'admin_users',
    column: 'totp_enabled',
    definition: 'INTEGER NOT NULL DEFAULT 0',
  },
  { table: 'admin_users', column: 'totp_enabled_at', definition: 'TEXT' },
  { table: 'admin_users', column: 'totp_last_counter', definition: 'INTEGER' },
  // Optional images, alt text and plan notes (migration 0003).
  { table: 'life_items', column: 'plan_notes', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'life_items', column: 'cover_image_key', definition: 'TEXT' },
  { table: 'life_items', column: 'cover_image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'life_items', column: 'proof_image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'books', column: 'cover_image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'drawings', column: 'image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'milestones', column: 'image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
];

async function addMissingColumns(db: D1Database): Promise<void> {
  const tables = [...new Set(ADDED_COLUMNS.map((entry) => entry.table))];
  for (const table of tables) {
    const { results } = await db
      .prepare(`PRAGMA table_info(${table})`)
      .all<{ name: string }>();
    const existing = new Set(results.map((row) => row.name));
    for (const entry of ADDED_COLUMNS.filter((item) => item.table === table)) {
      if (!existing.has(entry.column)) {
        await db
          .prepare(
            `ALTER TABLE ${table} ADD COLUMN ${entry.column} ${entry.definition}`,
          )
          .run();
      }
    }
  }
}

const ensured = new WeakSet<object>();
const pending = new WeakMap<object, Promise<void>>();

/**
 * Create tables if they are missing. Runs once per Worker isolate
 * per database binding; every statement is idempotent.
 */
export async function ensureSchema(db: D1Database): Promise<void> {
  if (ensured.has(db)) return;
  let run = pending.get(db);
  if (!run) {
    run = (async () => {
      await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
      await addMissingColumns(db);
      ensured.add(db);
    })();
    pending.set(db, run);
  }
  try {
    await run;
  } catch (err) {
    pending.delete(db);
    throw err;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return crypto.randomUUID();
}
