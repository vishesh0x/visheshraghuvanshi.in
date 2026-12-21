/**
 * D1 stores the data for rate limits.
 *
 * Each claim inserts 1 attempt row in 1 atomic statement.
 * The statement inserts only under each limit.
 * Parallel requests therefore share 1 hard limit.
 * A caller claims a slot before a secret check.
 * A success marks the row as a success.
 * Failure rows count until the window ends.
 * A pure function makes retry decisions for tests.
 */

export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_GLOBAL_MAX_FAILURES = 10;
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

async function cleanupLoginAttempts(db: D1Database): Promise<void> {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  await db
    .prepare(`DELETE FROM login_attempts WHERE created_at < ?`)
    .bind(cutoff)
    .run();
}

export interface AttemptClaim {
  allowed: boolean;
  /** The row id for a success mark. Null means no slot. */
  id: string | null;
  retryAfterSeconds: number;
}

/**
 * The function claims 1 login attempt slot atomically.
 * The per-IP limit and the global account limit both apply.
 * IP rotation therefore gives no new global budget.
 * The scope value also serves setup and security actions.
 *
 * A trusted device skips the global account limit.
 * Thus an attacker cannot lock out the owner.
 * The per-IP limit still applies to a trusted device.
 */
export async function claimLoginAttempt(
  db: D1Database,
  email: string,
  ip: string,
  nowMs: number = Date.now(),
  options: { trustedDevice?: boolean } = {},
): Promise<AttemptClaim> {
  const globalMax = options.trustedDevice
    ? Number.MAX_SAFE_INTEGER
    : LOGIN_GLOBAL_MAX_FAILURES;
  const id = crypto.randomUUID();
  const since = new Date(nowMs - LOGIN_WINDOW_MS).toISOString();
  const now = new Date(nowMs).toISOString();
  const result = await db
    .prepare(
      `INSERT INTO login_attempts (id, email, ip, success, created_at)
       SELECT ?, ?, ?, 0, ?
       WHERE (SELECT COUNT(*) FROM login_attempts
              WHERE email = ? AND ip = ? AND success = 0
                AND created_at >= ?) < ?
         AND (SELECT COUNT(*) FROM login_attempts
              WHERE email = ? AND success = 0
                AND created_at >= ?) < ?`,
    )
    .bind(
      id,
      email,
      ip,
      now,
      email,
      ip,
      since,
      LOGIN_MAX_FAILURES,
      email,
      since,
      globalMax,
    )
    .run();
  await cleanupLoginAttempts(db);
  if ((result.meta?.changes ?? 0) > 0) {
    return { allowed: true, id, retryAfterSeconds: 0 };
  }
  const decision = await checkLoginRateLimit(db, email, ip, nowMs, globalMax);
  return {
    allowed: false,
    id: null,
    retryAfterSeconds: Math.max(1, decision.retryAfterSeconds),
  };
}

/** The function marks a claimed attempt as a success. */
export async function markLoginAttemptSuccess(
  db: D1Database,
  id: string | null,
): Promise<void> {
  if (!id) return;
  await db
    .prepare(`UPDATE login_attempts SET success = 1 WHERE id = ?`)
    .bind(id)
    .run();
}

export async function checkLoginRateLimit(
  db: D1Database,
  email: string,
  ip: string,
  nowMs: number = Date.now(),
  globalMax: number = LOGIN_GLOBAL_MAX_FAILURES,
): Promise<RateLimitDecision> {
  const since = new Date(nowMs - LOGIN_WINDOW_MS).toISOString();
  const perIp = await db
    .prepare(
      `SELECT created_at FROM login_attempts
       WHERE email = ? AND ip = ? AND success = 0 AND created_at >= ?
       ORDER BY created_at DESC LIMIT 50`,
    )
    .bind(email, ip, since)
    .all<{ created_at: string }>();
  const perIpDecision = evaluateLoginRateLimit(
    perIp.results.map((row) => Date.parse(row.created_at)),
    nowMs,
  );
  if (perIpDecision.locked) return perIpDecision;
  const global = await db
    .prepare(
      `SELECT created_at FROM login_attempts
       WHERE email = ? AND success = 0 AND created_at >= ?
       ORDER BY created_at DESC LIMIT 50`,
    )
    .bind(email, since)
    .all<{ created_at: string }>();
  return evaluateLoginRateLimit(
    global.results.map((row) => Date.parse(row.created_at)),
    nowMs,
    globalMax,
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
  await cleanupLoginAttempts(db);
}

// ------------------------------------------------------------------
// The contact form limit uses the same atomic claim method.
// Each attempt counts. Validation failures count also.
// The system stores only a hash of the IP address.
// ------------------------------------------------------------------

export const CONTACT_MAX_ATTEMPTS = 5;
export const CONTACT_EMAIL_MAX_ATTEMPTS = 5;
export const CONTACT_GLOBAL_MAX_ATTEMPTS = 30;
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

/**
 * The function claims 1 contact attempt slot atomically.
 * The IP limit, the email limit, and the global limit apply.
 */
export async function claimContactAttempt(
  db: D1Database,
  ipHash: string,
  email: string,
  nowMs: number = Date.now(),
): Promise<AttemptClaim> {
  const id = crypto.randomUUID();
  const since = new Date(nowMs - CONTACT_WINDOW_MS).toISOString();
  const now = new Date(nowMs).toISOString();
  const result = await db
    .prepare(
      `INSERT INTO contact_attempts (id, ip_hash, email, accepted, created_at)
       SELECT ?, ?, ?, 0, ?
       WHERE (SELECT COUNT(*) FROM contact_attempts
              WHERE ip_hash = ? AND created_at >= ?) < ?
         AND (? = '' OR (SELECT COUNT(*) FROM contact_attempts
              WHERE email = ? AND created_at >= ?) < ?)
         AND (SELECT COUNT(*) FROM contact_attempts
              WHERE created_at >= ?) < ?`,
    )
    .bind(
      id,
      ipHash,
      email,
      now,
      ipHash,
      since,
      CONTACT_MAX_ATTEMPTS,
      email,
      email,
      since,
      CONTACT_EMAIL_MAX_ATTEMPTS,
      since,
      CONTACT_GLOBAL_MAX_ATTEMPTS,
    )
    .run();
  const cutoff = new Date(nowMs - 2 * 24 * 60 * 60 * 1000).toISOString();
  await db
    .prepare(`DELETE FROM contact_attempts WHERE created_at < ?`)
    .bind(cutoff)
    .run();
  if ((result.meta?.changes ?? 0) > 0) {
    return { allowed: true, id, retryAfterSeconds: 0 };
  }
  const decision = await checkContactRateLimit(db, ipHash, nowMs);
  return {
    allowed: false,
    id: null,
    retryAfterSeconds: Math.max(60, decision.retryAfterSeconds),
  };
}

/** The function marks a claimed contact attempt as accepted. */
export async function markContactAttemptAccepted(
  db: D1Database,
  id: string | null,
): Promise<void> {
  if (!id) return;
  await db
    .prepare(`UPDATE contact_attempts SET accepted = 1 WHERE id = ?`)
    .bind(id)
    .run();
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
  const cutoff = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  await db
    .prepare(`DELETE FROM contact_attempts WHERE created_at < ?`)
    .bind(cutoff)
    .run();
}
