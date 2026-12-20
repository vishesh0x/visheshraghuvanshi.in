/**
 * D1 stores the data for the login rate limit.
 *
 * The system records each login attempt in login_attempts. The
 * system counts recent failures for the same email address and IP
 * address before a password check. The system blocks the account
 * for the rest of the window at the limit. A pure function makes
 * the decision. Tests can check the pure function.
 */

export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export interface RateLimitDecision {
  locked: boolean;
  /** The value gives the seconds until the oldest failure leaves the window. */
  retryAfterSeconds: number;
  failuresInWindow: number;
}

export function evaluateLoginRateLimit(
  failureTimestampsMs: number[],
  nowMs: number,
  maxFailures: number = LOGIN_MAX_FAILURES,
  windowMs: number = LOGIN_WINDOW_MS,
): RateLimitDecision {
  const inWindow = failureTimestampsMs
    .filter((ts) => nowMs - ts < windowMs)
    .sort((a, b) => a - b);
  if (inWindow.length < maxFailures) {
    return { locked: false, retryAfterSeconds: 0, failuresInWindow: inWindow.length };
  }
  const oldest = inWindow[inWindow.length - maxFailures];
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((oldest + windowMs - nowMs) / 1000),
  );
  return { locked: true, retryAfterSeconds, failuresInWindow: inWindow.length };
}

export async function checkLoginRateLimit(
  db: D1Database,
  email: string,
  ip: string,
  nowMs: number = Date.now(),
): Promise<RateLimitDecision> {
  const since = new Date(nowMs - LOGIN_WINDOW_MS).toISOString();
  const { results } = await db
    .prepare(
      `SELECT created_at FROM login_attempts
       WHERE email = ? AND ip = ? AND success = 0 AND created_at >= ?
       ORDER BY created_at DESC LIMIT 50`,
    )
    .bind(email, ip, since)
    .all<{ created_at: string }>();
  return evaluateLoginRateLimit(
    results.map((row) => Date.parse(row.created_at)),
    nowMs,
  );
}

export async function recordLoginAttempt(
  db: D1Database,
  email: string,
  ip: string,
  success: boolean,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO login_attempts (id, email, ip, success, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(crypto.randomUUID(), email, ip, success ? 1 : 0, new Date().toISOString())
    .run();
  // The system removes attempts with an age of more than 1 day.
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  await db
    .prepare(`DELETE FROM login_attempts WHERE created_at < ?`)
    .bind(cutoff)
    .run();
}

// ------------------------------------------------------------------
// The contact form rate limit uses the same D1 method as the login
// rate limit. Each attempt counts. The count includes a correct
// attempt and a spam attempt. A bot cannot test the honeypot and
// the spam test with no limit. The system stores only a hash of
// the IP address.
// ------------------------------------------------------------------

export const CONTACT_MAX_ATTEMPTS = 5;
export const CONTACT_WINDOW_MS = 60 * 60 * 1000;

export async function checkContactRateLimit(
  db: D1Database,
  ipHash: string,
  nowMs: number = Date.now(),
): Promise<RateLimitDecision> {
  const since = new Date(nowMs - CONTACT_WINDOW_MS).toISOString();
  const { results } = await db
    .prepare(
      `SELECT created_at FROM contact_attempts
       WHERE ip_hash = ? AND created_at >= ?
       ORDER BY created_at DESC LIMIT 50`,
    )
    .bind(ipHash, since)
    .all<{ created_at: string }>();
  return evaluateLoginRateLimit(
    results.map((row) => Date.parse(row.created_at)),
    nowMs,
    CONTACT_MAX_ATTEMPTS,
    CONTACT_WINDOW_MS,
  );
}

export async function recordContactAttempt(
  db: D1Database,
  ipHash: string,
  email: string,
  accepted: boolean,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO contact_attempts (id, ip_hash, email, accepted, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      ipHash,
      email,
      accepted ? 1 : 0,
      new Date().toISOString(),
    )
    .run();
  // The system removes attempts with an age of more than 2 days.
  const cutoff = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  await db
    .prepare(`DELETE FROM contact_attempts WHERE created_at < ?`)
    .bind(cutoff)
    .run();
}
