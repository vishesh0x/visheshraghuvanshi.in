/**
 * Login rate limiting, D1 backed.
 *
 * Every login attempt is recorded in login_attempts. Before checking
 * a password we count recent failures for the same email and IP; at
 * the limit the account is locked for the rest of the window. The
 * decision itself is a pure function so it can be unit tested.
 */

export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export interface RateLimitDecision {
  locked: boolean;
  /** Seconds until the oldest failure leaves the window. */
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
  // Keep the table small: drop attempts older than a day.
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  await db
    .prepare(`DELETE FROM login_attempts WHERE created_at < ?`)
    .bind(cutoff)
    .run();
}
