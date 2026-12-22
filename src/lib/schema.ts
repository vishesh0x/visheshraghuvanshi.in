/**
 * Database schema.
 *
 * The files in migrations/ have the same statements. A user can run
 * the migrations directly. The app also runs the statements at the
 * first use. The app uses CREATE TABLE IF NOT EXISTS. The app uses
 * ADD COLUMN for a column from a later release. A new empty D1
 * database in Cloudflare then works with no manual step. An old
 * database gets new columns with no manual step. Keep the 2 forms
 * equal after a table change or a column change.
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
  `CREATE TABLE IF NOT EXISTS notes (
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
   )`,
  `CREATE TABLE IF NOT EXISTS admin_users (
     id TEXT PRIMARY KEY,
     email TEXT NOT NULL UNIQUE,
     password_hash TEXT NOT NULL,
     password_salt TEXT NOT NULL,
     password_iterations INTEGER NOT NULL,
     password_kdf TEXT,
     totp_secret TEXT,
     totp_pending_secret TEXT,
     totp_pending_expires_at TEXT,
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
  // Each TOTP recovery code works 1 time. The system stores only a hash.
  `CREATE TABLE IF NOT EXISTS recovery_codes (
     id TEXT PRIMARY KEY,
     admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
     code_hash TEXT NOT NULL UNIQUE,
     created_at TEXT NOT NULL,
     used_at TEXT
   )`,
  // The password is correct. The user must enter the TOTP code. The
  // id is the SHA-256 hash of the pending login cookie token. This
  // row alone does not give a session.
  `CREATE TABLE IF NOT EXISTS pending_logins (
     id TEXT PRIMARY KEY,
     admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
     attempts INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     user_agent TEXT NOT NULL DEFAULT '',
     ip TEXT NOT NULL DEFAULT ''
   )`,
  // The table has messages from the public contact form. The owner
  // reads the messages at /admin/inbox. The is_demo value marks the
  // sample message. Demo removal removes the sample message and each
  // other demo row.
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
  // The table has contact form attempts for the rate limit. The
  // system stores only a SHA-256 hash of the IP address. The system
  // removes old rows at each write.
  `CREATE TABLE IF NOT EXISTS contact_attempts (
     id TEXT PRIMARY KEY,
     ip_hash TEXT NOT NULL DEFAULT '',
     email TEXT NOT NULL DEFAULT '',
     accepted INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL
   )`,
  // A trusted device had a full login before. The id is the SHA-256
  // hash of the device cookie token. A request with that cookie
  // skips the account-wide failure lock. The per-IP lock still
  // applies. Other people therefore cannot lock out the owner.
  `CREATE TABLE IF NOT EXISTS trusted_devices (
     id TEXT PRIMARY KEY,
     admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL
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
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_notes_slug ON notes (slug)`,
  `CREATE INDEX IF NOT EXISTS idx_notes_published ON notes (status, published_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_admin ON sessions (admin_id)`,
  `CREATE INDEX IF NOT EXISTS idx_trusted_devices_admin ON trusted_devices (admin_id)`,
  `CREATE INDEX IF NOT EXISTS idx_login_attempts_lookup
     ON login_attempts (email, ip, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_recovery_codes_admin
     ON recovery_codes (admin_id, used_at)`,
  `CREATE INDEX IF NOT EXISTS idx_contact_messages_status
     ON contact_messages (status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_contact_attempts_lookup
     ON contact_attempts (ip_hash, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_login_attempts_email
     ON login_attempts (email, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_contact_attempts_email
     ON contact_attempts (email, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_contact_attempts_time
     ON contact_attempts (created_at DESC)`
];

/** The list has columns from a later release. The code adds the columns to an old database. */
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
  { table: 'admin_users', column: 'password_kdf', definition: 'TEXT' },
  {
    table: 'admin_users',
    column: 'totp_pending_expires_at',
    definition: 'TEXT',
  },
  // Migration 0003 adds optional images, alt text, and plan notes.
  { table: 'life_items', column: 'plan_notes', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'life_items', column: 'cover_image_key', definition: 'TEXT' },
  { table: 'life_items', column: 'cover_image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'life_items', column: 'proof_image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'books', column: 'cover_image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'drawings', column: 'image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
  { table: 'milestones', column: 'image_alt', definition: "TEXT NOT NULL DEFAULT ''" },
  // Migration 0007 adds optional page numbers for books.
  { table: 'books', column: 'current_page', definition: 'INTEGER' },
  { table: 'books', column: 'total_pages', definition: 'INTEGER' },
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

/**
 * Change this value after each change to the schema lists above.
 * A database with this value in settings skips the full schema check.
 * Thus a new Worker instance needs 1 small query, not 10 or more.
 */
export const SCHEMA_VERSION = '2026-12-22.2';
const SCHEMA_VERSION_KEY = '_schema_version';

async function schemaIsCurrent(db: D1Database): Promise<boolean> {
  try {
    const row = await db
      .prepare(`SELECT value FROM settings WHERE key = ?`)
      .bind(SCHEMA_VERSION_KEY)
      .first<{ value: string }>();
    return row?.value === SCHEMA_VERSION;
  } catch {
    // The settings table does not exist yet.
    return false;
  }
}

const ensured = new WeakSet<object>();
const pending = new WeakMap<object, Promise<void>>();

/**
 * The function creates a table if the table does not exist. The
 * function runs 1 time for each Worker isolate and database
 * binding. Each statement is idempotent.
 */
export async function ensureSchema(db: D1Database): Promise<void> {
  if (ensured.has(db)) return;
  let run = pending.get(db);
  if (!run) {
    run = (async () => {
      if (await schemaIsCurrent(db)) {
        ensured.add(db);
        return;
      }
      await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
      await addMissingColumns(db);
      // The expression index allows 1 admin row only.
      // Old duplicate rows make the index fail.
      // The atomic setup insert still blocks a new row then.
      try {
        await db
          .prepare(
            `CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_singleton
             ON admin_users ((1))`,
          )
          .run();
      } catch {
        console.error('[schema] Duplicate admin rows block the singleton index.');
      }
      await db
        .prepare(
          `INSERT INTO settings (key, value, is_demo, updated_at) VALUES (?, ?, 0, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        )
        .bind(SCHEMA_VERSION_KEY, SCHEMA_VERSION, new Date().toISOString())
        .run();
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
