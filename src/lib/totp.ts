/**
 * The code gives TOTP two-factor authentication from RFC 6238.
 * RFC 4226 gives the HOTP method.
 *
 * The time step is 30 seconds. The code has 6 digits. The method
 * uses HMAC-SHA1. The check accepts 1 step before and 1 step after
 * the current step. The check returns the correct counter. A caller
 * stores the counter and rejects the same code again.
 *
 * D1 stores the shared secret in admin_users.totp_secret.
 * The TOTP_SECRET_KEY secret on the Worker encrypts the value.
 * The key needs 32 characters or more.
 * AES-GCM gives the encryption.
 * A database copy alone does not show the secret.
 * Enrollment fails without a correct key.
 * An old plain secret gets encryption after a correct login.
 * The system stores each recovery code only as a SHA-256 hash.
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
    if (index === -1) throw new Error('The base32 text has an invalid character.');
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/** The function makes a 160-bit secret. Authenticator apps use this size. */
export function generateTotpSecret(): string {
  return base32Encode(crypto.getRandomValues(new Uint8Array(20)));
}

/** The function puts a secret in groups of 4 characters for manual entry. */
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
 * The function checks a 6-digit code. The function returns the
 * correct counter or null. A caller must reject a counter with a
 * value equal to the last counter or less. Each code then works 1 time.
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

/** The function makes an otpauth:// URL for a QR code and an authenticator app. */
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
// The system shows recovery codes 1 time. The system stores only hashes. Each code works 1 time.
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

/** The function changes a recovery code to the standard form before a hash or a comparison. */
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
// The optional encryption of the stored secret uses AES-GCM and an
// env key. The stored form is enc:v1:<iv base64url>:<ciphertext base64url>.
// ------------------------------------------------------------------

const ENCRYPTED_PREFIX = 'enc:v1:';

async function encryptionKey(keyMaterial: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(keyMaterial));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, [
    'encrypt',
    'decrypt',
  ]);
}

export const TOTP_KEY_MIN_LENGTH = 32;

/** The function reports a usable TOTP encryption key. */
export function totpKeyProblem(
  keyMaterial: string | undefined,
): string | null {
  if (!keyMaterial || keyMaterial.length < TOTP_KEY_MIN_LENGTH) {
    return 'Set TOTP_SECRET_KEY with 32 characters or more. Then configure two-factor authentication again.';
  }
  return null;
}

/**
 * The function prepares a secret for storage.
 * The function encrypts the secret with AES-GCM.
 * A missing or short key gives an error.
 */
export async function protectSecret(
  secret: string,
  keyMaterial: string | undefined,
): Promise<string> {
  const problem = totpKeyProblem(keyMaterial);
  if (problem) throw new Error(problem);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await encryptionKey(keyMaterial!);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    encoder.encode(secret),
  );
  return `${ENCRYPTED_PREFIX}${bytesToBase64Url(iv)}:${bytesToBase64Url(new Uint8Array(ciphertext))}`;
}

/**
 * The function reads a stored secret. The function returns a plain
 * value with no change. An encrypted value needs the same
 * TOTP_SECRET_KEY. A missing key or an incorrect key gives an error.
 * A caller then checks recovery codes. A key error does not block
 * the owner from all access.
 */
export async function unprotectSecret(
  stored: string,
  keyMaterial: string | undefined,
): Promise<string> {
  if (!stored.startsWith(ENCRYPTED_PREFIX)) return stored;
  if (!keyMaterial || keyMaterial.length < TOTP_KEY_MIN_LENGTH) {
    throw new Error('The TOTP secret is encrypted. Set TOTP_SECRET_KEY with 32 characters or more.');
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
