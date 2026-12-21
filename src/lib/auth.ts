/**
 * The system has 1 admin account.
 *
 * A POST request to /api/auth/setup with the SETUP_TOKEN secret
 * creates the admin account. The system also adds demo content.
 * The setup then closes. The owner can delete the token.
 *
 * A session uses a random token in an httpOnly cookie. D1 stores
 * the SHA-256 hash of the token. A session ends after 30 days.
 * Logout and a password change end a session.
 *
 * A correct password creates only a short pending login if TOTP is
 * active. The user must enter a correct TOTP code or recovery code.
 * The system creates a session only after a correct code.
 */
import {
  hashPassword,
  normaliseEmail,
  randomToken,
  sha256Hex,
  verifyPassword,
  type PasswordRecord,
} from './crypto';
import { newId, nowIso } from './schema';
import { generateRecoveryCodes, hashRecoveryCode } from './totp';

// The __Host- prefix needs Secure and Path=/ and no Domain.
// HTTPS requests use the prefixed names.
// Local HTTP development uses the plain names.
export const SESSION_COOKIE = '__Host-session';
export const LEGACY_SESSION_COOKIE = 'session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_IDLE_MS = 7 * 24 * 60 * 60 * 1000;
export const PENDING_LOGIN_COOKIE = '__Host-pending_login';
export const LEGACY_PENDING_LOGIN_COOKIE = 'pending_login';

/** The function gives the session cookie name for a request URL. */
export function sessionCookieName(requestUrl: string): string {
  return new URL(requestUrl).protocol === 'https:'
    ? SESSION_COOKIE
    : LEGACY_SESSION_COOKIE;
}

/** The function gives the pending login cookie name for a URL. */
export function pendingLoginCookieName(requestUrl: string): string {
  return new URL(requestUrl).protocol === 'https:'
    ? PENDING_LOGIN_COOKIE
    : LEGACY_PENDING_LOGIN_COOKIE;
}
// The device cookie marks a browser with a full login before.
export const DEVICE_COOKIE = '__Host-device';
export const LEGACY_DEVICE_COOKIE = 'device';
export const DEVICE_TTL_MS = 180 * 24 * 60 * 60 * 1000;

/** The function gives the device cookie name for a request URL. */
export function deviceCookieName(requestUrl: string): string {
  return new URL(requestUrl).protocol === 'https:'
    ? DEVICE_COOKIE
    : LEGACY_DEVICE_COOKIE;
}

export const PENDING_LOGIN_TTL_MS = 5 * 60 * 1000;
export const PENDING_LOGIN_MAX_ATTEMPTS = 5;

export interface AdminUser extends PasswordRecord {
  id: string;
  email: string;
  /** The stored TOTP secret uses plain base32 or the enc:v1 form. Read totp.ts for details. */
  totp_secret: string | null;
  totp_pending_secret: string | null;
  totp_enabled: number;
  totp_enabled_at: string | null;
  /** The last correct TOTP counter. The system rejects an old counter. */
  totp_last_counter: number | null;
  totp_pending_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export function totpEnabled(admin: AdminUser | null): boolean {
  return admin !== null && admin.totp_enabled === 1 && Boolean(admin.totp_secret);
}

export async function getAdmin(db: D1Database): Promise<AdminUser | null> {
  return db
    .prepare(`SELECT * FROM admin_users ORDER BY created_at ASC LIMIT 1`)
    .first<AdminUser>();
}

export async function getAdminByEmail(
  db: D1Database,
  email: string,
): Promise<AdminUser | null> {
  return db
    .prepare(`SELECT * FROM admin_users WHERE email = ?`)
    .bind(normaliseEmail(email))
    .first<AdminUser>();
}

export async function createAdmin(
  db: D1Database,
  email: string,
  password: string,
): Promise<AdminUser | null> {
  const record = await hashPassword(password);
  const admin: AdminUser = {
    id: newId(),
    email: normaliseEmail(email),
    ...record,
    totp_secret: null,
    totp_pending_secret: null,
    totp_enabled: 0,
    totp_enabled_at: null,
    totp_last_counter: null,
    totp_pending_expires_at: null,
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  // 1 atomic statement creates the only admin row.
  // A parallel setup request inserts no second row.
  const result = await db
    .prepare(
      `INSERT INTO admin_users
         (id, email, password_hash, password_salt, password_iterations,
          password_kdf, created_at, updated_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM admin_users)`,
    )
    .bind(
      admin.id,
      admin.email,
      admin.password_hash,
      admin.password_salt,
      admin.password_iterations,
      admin.password_kdf ?? null,
      admin.created_at,
      admin.updated_at,
    )
    .run();
  return (result.meta?.changes ?? 0) > 0 ? admin : null;
}

export async function setAdminPassword(
  db: D1Database,
  adminId: string,
  password: string,
): Promise<void> {
  const record = await hashPassword(password);
  await db
    .prepare(
      `UPDATE admin_users
       SET password_hash = ?, password_salt = ?, password_iterations = ?,
           password_kdf = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      record.password_hash,
      record.password_salt,
      record.password_iterations,
      record.password_kdf ?? null,
      nowIso(),
      adminId,
    )
    .run();
}

export async function checkAdminPassword(
  admin: AdminUser,
  password: string,
): Promise<boolean> {
  return verifyPassword(password, admin);
}

export interface SessionInfo {
  admin: { id: string; email: string };
  expires_at: string;
}

export async function createSession(
  db: D1Database,
  adminId: string,
  meta: { userAgent?: string; ip?: string } = {},
): Promise<{ token: string; expiresAt: string }> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  await db
    .prepare(
      `INSERT INTO sessions (id, admin_id, created_at, expires_at, last_seen_at, user_agent, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      await sha256Hex(token),
      adminId,
      nowIso(),
      expiresAt,
      nowIso(),
      (meta.userAgent ?? '').slice(0, 300),
      meta.ip ?? '',
    )
    .run();
  return { token, expiresAt };
}

export async function getSession(
  db: D1Database,
  token: string | undefined,
): Promise<SessionInfo | null> {
  if (!token) return null;
  const row = await db
    .prepare(
      `SELECT s.expires_at AS expires_at, s.last_seen_at AS last_seen_at,
              a.id AS admin_id, a.email AS email
       FROM sessions s JOIN admin_users a ON a.id = s.admin_id
       WHERE s.id = ?`,
    )
    .bind(await sha256Hex(token))
    .first<{
      expires_at: string;
      last_seen_at: string;
      admin_id: string;
      email: string;
    }>();
  if (!row) return null;
  const now = Date.now();
  if (Date.parse(row.expires_at) <= now) {
    await destroySession(db, token);
    return null;
  }
  // An idle session ends after 7 days without use.
  const lastSeen = Date.parse(row.last_seen_at);
  if (Number.isFinite(lastSeen) && now - lastSeen > SESSION_IDLE_MS) {
    await destroySession(db, token);
    return null;
  }
  if (!Number.isFinite(lastSeen) || now - lastSeen > 60 * 60 * 1000) {
    await db
      .prepare(`UPDATE sessions SET last_seen_at = ? WHERE id = ?`)
      .bind(nowIso(), await sha256Hex(token))
      .run();
  }
  return {
    admin: { id: row.admin_id, email: row.email },
    expires_at: row.expires_at,
  };
}

export async function destroySession(db: D1Database, token: string): Promise<void> {
  await db
    .prepare(`DELETE FROM sessions WHERE id = ?`)
    .bind(await sha256Hex(token))
    .run();
}

export async function destroyAllSessions(
  db: D1Database,
  adminId: string,
): Promise<void> {
  await db.prepare(`DELETE FROM sessions WHERE admin_id = ?`).bind(adminId).run();
}

/** The function deletes each pending login for the admin. */
export async function destroyAllPendingLogins(
  db: D1Database,
  adminId: string,
): Promise<void> {
  await db
    .prepare(`DELETE FROM pending_logins WHERE admin_id = ?`)
    .bind(adminId)
    .run();
}

/**
 * The function gives the cookie options. The function sets Secure
 * for an HTTPS request. Local HTTP development still works. The
 * production site uses Secure.
 */
export function sessionCookieOptions(requestUrl: string) {
  return {
    httpOnly: true,
    sameSite: 'Lax' as const,
    secure: new URL(requestUrl).protocol === 'https:',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

// ------------------------------------------------------------------
// A pending login has a correct password. The user must enter a TOTP code.
// ------------------------------------------------------------------

export interface PendingLogin {
  id: string;
  admin_id: string;
  attempts: number;
  expires_at: string;
}

export async function createPendingLogin(
  db: D1Database,
  adminId: string,
  meta: { userAgent?: string; ip?: string } = {},
): Promise<{ token: string; expiresAt: string }> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + PENDING_LOGIN_TTL_MS).toISOString();
  // The admin has 1 pending login at most. A new password entry replaces the old pending login.
  await db.prepare(`DELETE FROM pending_logins WHERE admin_id = ?`).bind(adminId).run();
  await db
    .prepare(
      `INSERT INTO pending_logins
         (id, admin_id, attempts, created_at, expires_at, user_agent, ip)
       VALUES (?, ?, 0, ?, ?, ?, ?)`,
    )
    .bind(
      await sha256Hex(token),
      adminId,
      nowIso(),
      expiresAt,
      (meta.userAgent ?? '').slice(0, 300),
      meta.ip ?? '',
    )
    .run();
  return { token, expiresAt };
}

export async function getPendingLogin(
  db: D1Database,
  token: string | undefined,
): Promise<PendingLogin | null> {
  if (!token) return null;
  const row = await db
    .prepare(
      `SELECT id, admin_id, attempts, expires_at FROM pending_logins WHERE id = ?`,
    )
    .bind(await sha256Hex(token))
    .first<PendingLogin>();
  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    await destroyPendingLogin(db, token);
    return null;
  }
  return row;
}

export async function destroyPendingLogin(
  db: D1Database,
  token: string,
): Promise<void> {
  await db
    .prepare(`DELETE FROM pending_logins WHERE id = ?`)
    .bind(await sha256Hex(token))
    .run();
}

/**
 * The function claims 1 code attempt before verification.
 * 1 atomic update applies the limit condition.
 * Parallel guesses therefore test 5 codes at most.
 * The function returns the new total, or null at the limit.
 */
export async function claimPendingLoginAttempt(
  db: D1Database,
  pendingId: string,
): Promise<number | null> {
  const result = await db
    .prepare(
      `UPDATE pending_logins SET attempts = attempts + 1
       WHERE id = ? AND attempts < ? AND expires_at > ?`,
    )
    .bind(pendingId, PENDING_LOGIN_MAX_ATTEMPTS, nowIso())
    .run();
  if ((result.meta?.changes ?? 0) === 0) return null;
  const row = await db
    .prepare(`SELECT attempts FROM pending_logins WHERE id = ?`)
    .bind(pendingId)
    .first<{ attempts: number }>();
  return row?.attempts ?? null;
}

/** The function counts a failed code attempt. The function returns the new total. */
export async function recordPendingLoginFailure(
  db: D1Database,
  pendingId: string,
): Promise<number> {
  const attempts = await claimPendingLoginAttempt(db, pendingId);
  return attempts ?? PENDING_LOGIN_MAX_ATTEMPTS;
}

export function pendingLoginCookieOptions(requestUrl: string) {
  return {
    httpOnly: true,
    sameSite: 'Lax' as const,
    secure: new URL(requestUrl).protocol === 'https:',
    path: '/',
    maxAge: Math.floor(PENDING_LOGIN_TTL_MS / 1000),
  };
}

// ------------------------------------------------------------------
// The system creates recovery codes in 1 group. The system shows
// the codes 1 time. The system stores only hashes. Each code works 1 time.
// ------------------------------------------------------------------

export async function replaceRecoveryCodes(
  db: D1Database,
  adminId: string,
): Promise<string[]> {
  const codes = generateRecoveryCodes();
  await db.prepare(`DELETE FROM recovery_codes WHERE admin_id = ?`).bind(adminId).run();
  for (const code of codes) {
    await db
      .prepare(
        `INSERT INTO recovery_codes (id, admin_id, code_hash, created_at, used_at)
         VALUES (?, ?, ?, ?, NULL)`,
      )
      .bind(newId(), adminId, await hashRecoveryCode(code), nowIso())
      .run();
  }
  return codes;
}

export async function recoveryCodesRemaining(
  db: D1Database,
  adminId: string,
): Promise<number> {
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM recovery_codes
       WHERE admin_id = ? AND used_at IS NULL`,
    )
    .bind(adminId)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

/** The function uses a recovery code. The function returns true only for the first use. */
export async function consumeRecoveryCode(
  db: D1Database,
  adminId: string,
  code: string,
): Promise<boolean> {
  const hash = await hashRecoveryCode(code);
  const row = await db
    .prepare(
      `SELECT id FROM recovery_codes
       WHERE admin_id = ? AND code_hash = ? AND used_at IS NULL`,
    )
    .bind(adminId, hash)
    .first<{ id: string }>();
  if (!row) return false;
  const result = await db
    .prepare(
      `UPDATE recovery_codes SET used_at = ? WHERE id = ? AND used_at IS NULL`,
    )
    .bind(nowIso(), row.id)
    .run();
  return (result.meta?.changes ?? 0) > 0;
}

export async function deleteRecoveryCodes(
  db: D1Database,
  adminId: string,
): Promise<void> {
  await db.prepare(`DELETE FROM recovery_codes WHERE admin_id = ?`).bind(adminId).run();
}

// ------------------------------------------------------------------
// Trusted devices. A full login marks the browser as trusted.
// A trusted browser skips the account-wide failure lock.
// ------------------------------------------------------------------

/** The function stores a new trusted device and gives its token. */
export async function createTrustedDevice(
  db: D1Database,
  adminId: string,
): Promise<string> {
  const token = randomToken();
  await db
    .prepare(
      `INSERT INTO trusted_devices (id, admin_id, created_at, expires_at)
       VALUES (?, ?, ?, ?)`,
    )
    .bind(
      await sha256Hex(token),
      adminId,
      nowIso(),
      new Date(Date.now() + DEVICE_TTL_MS).toISOString(),
    )
    .run();
  await db
    .prepare(`DELETE FROM trusted_devices WHERE expires_at < ?`)
    .bind(nowIso())
    .run();
  return token;
}

/**
 * The function tells if a device token belongs to the admin with
 * this email address. An unknown or expired token gives false.
 */
export async function isTrustedDevice(
  db: D1Database,
  token: string | undefined,
  email: string,
): Promise<boolean> {
  if (!token || !email) return false;
  const row = await db
    .prepare(
      `SELECT d.expires_at AS expires_at
       FROM trusted_devices d JOIN admin_users a ON a.id = d.admin_id
       WHERE d.id = ? AND a.email = ?`,
    )
    .bind(await sha256Hex(token), email)
    .first<{ expires_at: string }>();
  return Boolean(row && Date.parse(row.expires_at) > Date.now());
}

/** The function removes each trusted device of the admin. */
export async function destroyAllTrustedDevices(
  db: D1Database,
  adminId: string,
): Promise<void> {
  await db
    .prepare(`DELETE FROM trusted_devices WHERE admin_id = ?`)
    .bind(adminId)
    .run();
}

/** The function gives the device cookie options. */
export function deviceCookieOptions(requestUrl: string) {
  return {
    httpOnly: true,
    sameSite: 'Strict' as const,
    secure: new URL(requestUrl).protocol === 'https:',
    path: '/',
    maxAge: Math.floor(DEVICE_TTL_MS / 1000),
  };
}
