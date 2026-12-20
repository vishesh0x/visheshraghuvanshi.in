/**
 * TOTP two-factor authentication, RFC 6238 (HOTP from RFC 4226).
 *
 * 30 second window, 6 digits, HMAC-SHA1, plus or minus one step of
 * clock drift accepted. Verification returns the matched counter so
 * callers can store it and reject replays of the same code.
 *
 * The shared secret lives in D1 (admin_users.totp_secret). When the
 * optional TOTP_SECRET_KEY secret is set on the Worker, the stored
 * value is AES-GCM encrypted with a key derived from it, so a leaked
 * database alone does not reveal the secret. Without that key the
 * secret is stored as plain base32 in D1; README documents both.
 * Recovery codes are only ever stored as SHA-256 hashes.
 */
import {
  base64UrlToBytes,
  bytesToBase64Url,
  sha256Hex,
  timingSafeEqual,
} from './crypto';

export const TOTP_STEP_SECONDS = 30;
export const TOTP_DIGITS = 6;
export const TOTP_DRIFT_STEPS = 1;
export const RECOVERY_CODE_COUNT = 10;

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(text: string): Uint8Array {
  const clean = text.toUpperCase().replace(/[\s=-]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const index = BASE32_ALPHABET.indexOf(ch);
    if (index === -1) throw new Error('Invalid base32 character.');
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/** 160 bit secret, the size authenticator apps expect. */
export function generateTotpSecret(): string {
  return base32Encode(crypto.getRandomValues(new Uint8Array(20)));
}

/** Group a secret in fours for manual entry, e.g. "JBSW Y3DP ...". */
export function formatSecret(secret: string): string {
  return secret.replace(/(.{4})/g, '$1 ').trim();
}

export async function hotp(
  secretBytes: Uint8Array,
  counter: number,
  digits: number = TOTP_DIGITS,
): Promise<string> {
  const counterBytes = new Uint8Array(8);
  let remaining = BigInt(counter);
  for (let i = 7; i >= 0; i--) {
    counterBytes[i] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }
  const key = await crypto.subtle.importKey(
    'raw',
    secretBytes as BufferSource,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, counterBytes as BufferSource),
  );
  const offset = signature[signature.length - 1] & 0x0f;
  const binary =
    ((signature[offset] & 0x7f) << 24) |
    ((signature[offset + 1] & 0xff) << 16) |
    ((signature[offset + 2] & 0xff) << 8) |
    (signature[offset + 3] & 0xff);
  return String(binary % 10 ** digits).padStart(digits, '0');
}

export function totpCounter(timeMs: number = Date.now()): number {
  return Math.floor(timeMs / 1000 / TOTP_STEP_SECONDS);
}

export async function totpCode(
  secretBase32: string,
  timeMs: number = Date.now(),
  digits: number = TOTP_DIGITS,
): Promise<string> {
  return hotp(base32Decode(secretBase32), totpCounter(timeMs), digits);
}

/**
 * Verify a 6 digit code. Returns the matched counter, or null.
 * Callers must reject counters at or below the last accepted one,
 * which makes every code single-use even inside its validity window.
 */
export async function verifyTotp(
  secretBase32: string,
  code: string,
  timeMs: number = Date.now(),
  driftSteps: number = TOTP_DRIFT_STEPS,
): Promise<number | null> {
  const clean = code.replace(/[\s-]/g, '');
  if (!/^\d{6}$/.test(clean)) return null;
  let secretBytes: Uint8Array;
  try {
    secretBytes = base32Decode(secretBase32);
  } catch {
    return null;
  }
  const counter = totpCounter(timeMs);
  for (let step = -driftSteps; step <= driftSteps; step++) {
    const expected = await hotp(secretBytes, counter + step);
    if (timingSafeEqual(expected, clean)) return counter + step;
  }
  return null;
}

/** otpauth:// URL for QR codes and authenticator app enrolment. */
export function otpauthUrl(options: {
  issuer: string;
  account: string;
  secret: string;
}): string {
  const label = encodeURIComponent(`${options.issuer}:${options.account}`);
  const params = new URLSearchParams({
    secret: options.secret,
    issuer: options.issuer,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

// ------------------------------------------------------------------
// Recovery codes: shown once, stored hashed, single-use.
// ------------------------------------------------------------------

const RECOVERY_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateRecoveryCodes(
  count: number = RECOVERY_CODE_COUNT,
): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    const chars = Array.from(
      bytes,
      (byte) => RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length],
    ).join('');
    codes.push(`${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`);
  }
  return codes;
}

/** Normalise a typed recovery code before hashing or comparing. */
export function normaliseRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function looksLikeRecoveryCode(code: string): boolean {
  return normaliseRecoveryCode(code).length >= 10;
}

export async function hashRecoveryCode(code: string): Promise<string> {
  return sha256Hex(`recovery:${normaliseRecoveryCode(code)}`);
}

// ------------------------------------------------------------------
// Optional encryption of the stored secret (AES-GCM, env key).
// Stored form: enc:v1:<iv base64url>:<ciphertext base64url>
// ------------------------------------------------------------------

const ENCRYPTED_PREFIX = 'enc:v1:';

async function encryptionKey(keyMaterial: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(keyMaterial));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, [
    'encrypt',
    'decrypt',
  ]);
}

/**
 * Prepare a secret for storage. With a key configured it is
 * encrypted; without one it is stored as plain base32 (documented).
 */
export async function protectSecret(
  secret: string,
  keyMaterial: string | undefined,
): Promise<string> {
  if (!keyMaterial) return secret;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await encryptionKey(keyMaterial);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    encoder.encode(secret),
  );
  return `${ENCRYPTED_PREFIX}${bytesToBase64Url(iv)}:${bytesToBase64Url(new Uint8Array(ciphertext))}`;
}

/**
 * Read a stored secret back. Plain values pass through. Encrypted
 * values need the same TOTP_SECRET_KEY that protected them; a
 * missing or wrong key throws, and callers fall back to recovery
 * codes so the owner is never fully locked out by a key mistake.
 */
export async function unprotectSecret(
  stored: string,
  keyMaterial: string | undefined,
): Promise<string> {
  if (!stored.startsWith(ENCRYPTED_PREFIX)) return stored;
  if (!keyMaterial) {
    throw new Error('TOTP secret is encrypted but TOTP_SECRET_KEY is not set.');
  }
  const [, , ivPart, cipherPart] = stored.split(':');
  const key = await encryptionKey(keyMaterial);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64UrlToBytes(ivPart) as BufferSource },
    key,
    base64UrlToBytes(cipherPart) as BufferSource,
  );
  return decoder.decode(plaintext);
}
