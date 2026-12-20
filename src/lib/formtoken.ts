/**
 * The contact form start time has a server signature.
 * A client cannot forge an old start time.
 * A missing token fails the spam check.
 * The signing secret stays in the settings table.
 * The settings API never returns that internal key.
 */
import { hmacSha256Base64Url, randomToken, timingSafeEqual } from './crypto';
import { nowIso } from './schema';

const SECRET_KEY = '_form_signing_secret';

async function signingSecret(db: D1Database): Promise<string> {
  const row = await db
    .prepare(`SELECT value FROM settings WHERE key = ?`)
    .bind(SECRET_KEY)
    .first<{ value: string }>();
  if (row?.value && row.value.length >= 32) return row.value;
  const secret = randomToken() + randomToken();
  await db
    .prepare(
      `INSERT INTO settings (key, value, is_demo, updated_at)
       VALUES (?, ?, 0, ?)
       ON CONFLICT(key) DO NOTHING`,
    )
    .bind(SECRET_KEY, secret, nowIso())
    .run();
  const stored = await db
    .prepare(`SELECT value FROM settings WHERE key = ?`)
    .bind(SECRET_KEY)
    .first<{ value: string }>();
  return stored?.value ?? secret;
}

/** The function makes a signed start-time token for the form. */
export async function makeFormStartToken(
  db: D1Database,
  nowMs: number = Date.now(),
): Promise<string> {
  const secret = await signingSecret(db);
  const signature = await hmacSha256Base64Url(secret, `contact:${nowMs}`);
  return `${nowMs}.${signature}`;
}

/**
 * The function checks a signed start-time token.
 * The function returns elapsed milliseconds, or null.
 */
export async function checkFormStartToken(
  db: D1Database,
  token: unknown,
  nowMs: number = Date.now(),
): Promise<number | null> {
  if (typeof token !== 'string') return null;
  const [timePart, signature, extra] = token.split('.');
  if (!timePart || !signature || extra !== undefined) return null;
  const startedAt = Number(timePart);
  if (!Number.isSafeInteger(startedAt) || startedAt <= 0) return null;
  const secret = await signingSecret(db);
  const expected = await hmacSha256Base64Url(secret, `contact:${startedAt}`);
  if (!timingSafeEqual(signature, expected)) return null;
  return nowMs - startedAt;
}
