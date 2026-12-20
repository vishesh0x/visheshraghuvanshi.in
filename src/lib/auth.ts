/**
 * Single admin authentication.
 *
 * First run: POST /api/auth/setup with the SETUP_TOKEN secret creates
 * the one admin account and seeds demo content. After that, setup is
 * closed forever and the token can be deleted.
 *
 * Sessions: random token in an httpOnly cookie, SHA-256 hash in D1,
 * 30 day expiry, revoked on logout and on password change.
 *
 * Two-factor: when TOTP is enabled (src/lib/totp.ts), a correct
 * password only creates a short-lived pending login. No session
 * exists until a valid TOTP or recovery code is presented.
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

export const SESSION_COOKIE = 'session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const PENDING_LOGIN_COOKIE = 'pending_login';
export const PENDING_LOGIN_TTL_MS = 5 * 60 * 1000;
export const PENDING_LOGIN_MAX_ATTEMPTS = 5;

export interface AdminUser extends PasswordRecord {
  id: string;
  email: string;
  /** Stored TOTP secret, plain base32 or enc:v1:... (see totp.ts). */
  totp_secret: string | null;
  totp_pending_secret: string | null;
  totp_enabled: number;
  totp_enabled_at: string | null;
  /** Last accepted TOTP counter, for replay rejection. */
  totp_last_counter: number | null;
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
): Promise<AdminUser> {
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
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  await db
    .prepare(
      `INSERT INTO admin_users
         (id, email, password_hash, password_salt, password_iterations, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      admin.id,
      admin.email,
      admin.password_hash,
      admin.password_salt,
      admin.password_iterations,
      admin.created_at,
      admin.updated_at,
    )
    .run();
  return admin;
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
       SET password_hash = ?, password_salt = ?, password_iterations = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      record.password_hash,
      record.password_salt,
      record.password_iterations,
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
      `SELECT s.expires_at AS expires_at, a.id AS admin_id, a.email AS email
       FROM sessions s JOIN admin_users a ON a.id = s.admin_id
       WHERE s.id = ?`,
    )
    .bind(await sha256Hex(token))
    .first<{ expires_at: string; admin_id: string; email: string }>();
  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    await destroySession(db, token);
    return null;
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

/**
 * Cookie options. Secure is set whenever the request arrived over
 * HTTPS, so local http development still works and production is
 * always Secure.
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
// Pending logins: password passed, TOTP code still owed.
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
  // One pending login per admin: a fresh password entry replaces it.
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

/** Count a failed code attempt; returns the new attempt total. */
export async function recordPendingLoginFailure(
  db: D1Database,
  pendingId: string,
): Promise<number> {
  await db
    .prepare(`UPDATE pending_logins SET attempts = attempts + 1 WHERE id = ?`)
    .bind(pendingId)
    .run();
  const row = await db
    .prepare(`SELECT attempts FROM pending_logins WHERE id = ?`)
    .bind(pendingId)
    .first<{ attempts: number }>();
  return row?.attempts ?? PENDING_LOGIN_MAX_ATTEMPTS;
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
// Recovery codes: generated in a batch, shown once, hashed at rest,
// each one works exactly once.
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

/** Consume a recovery code. True only the first time it is used. */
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
