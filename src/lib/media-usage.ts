/**
 * Storage clean-up for R2.
 *
 * The function referencedMediaKeys reads each image key that the
 * site uses. Content rows and Settings hold the keys. A text value
 * can also hold a /media/ address. The function reads those too.
 *
 * An unused file is an R2 object with no reference. A new upload
 * has no reference until the owner saves the form. Thus a file
 * from the last hour never counts as unused.
 */

export const RECENT_UPLOAD_MS = 60 * 60 * 1000;
export const MAX_LISTED_OBJECTS = 10_000;
export const MAX_DELETE_KEYS = 1000;

const KEY_COLUMNS: { table: string; column: string }[] = [
  { table: 'life_items', column: 'cover_image_key' },
  { table: 'life_items', column: 'proof_image_key' },
  { table: 'books', column: 'cover_image_key' },
  { table: 'drawings', column: 'image_key' },
  { table: 'milestones', column: 'image_key' },
];

const MEDIA_PATH = /\/media\/([A-Za-z0-9._\/-]+)/g;

/** The function gives the set of R2 keys that the site uses. */
export async function referencedMediaKeys(db: D1Database): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const { table, column } of KEY_COLUMNS) {
    const { results } = await db
      .prepare(`SELECT ${column} AS key FROM ${table} WHERE ${column} IS NOT NULL AND ${column} != ''`)
      .all<{ key: string }>();
    for (const row of results) keys.add(row.key);
  }
  const { results } = await db
    .prepare(`SELECT key, value FROM settings`)
    .all<{ key: string; value: string }>();
  for (const row of results) {
    if (row.key.endsWith('_image_key') && row.value) keys.add(row.value);
    for (const match of row.value.matchAll(MEDIA_PATH)) keys.add(match[1]);
  }
  // Text fields in content can hold a /media/ address too.
  const textQueries = [
    `SELECT COALESCE(plan_notes, '') || ' ' || COALESCE(proof_note, '') AS text FROM life_items`,
    `SELECT COALESCE(note, '') AS text FROM books`,
    `SELECT COALESCE(note, '') AS text FROM drawings`,
    `SELECT COALESCE(note, '') AS text FROM milestones`,
    `SELECT COALESCE(body, '') AS text FROM notes`,
  ];
  for (const sql of textQueries) {
    try {
      const rows = await db.prepare(sql).all<{ text: string }>();
      for (const row of rows.results) {
        for (const match of row.text.matchAll(MEDIA_PATH)) keys.add(match[1]);
      }
    } catch {
      // An old database can lack a text column. The image columns still count.
    }
  }
  return keys;
}

export interface StoredFile {
  key: string;
  size: number;
  uploaded: string;
}

export interface MediaReport {
  total_files: number;
  total_bytes: number;
  used_files: number;
  recent_files: number;
  unused: StoredFile[];
  unused_bytes: number;
  truncated: boolean;
}

/** The function lists R2 objects and sorts out the unused files. */
export async function mediaReport(
  db: D1Database,
  bucket: R2Bucket,
  nowMs: number = Date.now(),
): Promise<MediaReport> {
  const used = await referencedMediaKeys(db);
  const report: MediaReport = {
    total_files: 0,
    total_bytes: 0,
    used_files: 0,
    recent_files: 0,
    unused: [],
    unused_bytes: 0,
    truncated: false,
  };
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ cursor, limit: 1000 });
    for (const object of page.objects) {
      report.total_files += 1;
      report.total_bytes += object.size;
      const uploadedMs = object.uploaded ? new Date(object.uploaded).getTime() : nowMs;
      if (used.has(object.key)) {
        report.used_files += 1;
      } else if (nowMs - uploadedMs < RECENT_UPLOAD_MS) {
        report.recent_files += 1;
      } else {
        report.unused.push({
          key: object.key,
          size: object.size,
          uploaded: new Date(uploadedMs).toISOString(),
        });
        report.unused_bytes += object.size;
      }
    }
    cursor = page.truncated ? page.cursor : undefined;
    if (report.total_files >= MAX_LISTED_OBJECTS && cursor) {
      report.truncated = true;
      break;
    }
  } while (cursor);
  report.unused.sort((a, b) => b.size - a.size);
  return report;
}

/** The function tells if a key has a safe form for R2. */
export function isSafeMediaKey(key: unknown): key is string {
  return (
    typeof key === 'string' &&
    key.length > 0 &&
    key.length < 300 &&
    !key.includes('..') &&
    !key.startsWith('/') &&
    /^[A-Za-z0-9._\/-]+$/.test(key)
  );
}
