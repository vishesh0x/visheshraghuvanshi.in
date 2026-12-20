/**
 * The helpers hash passwords and make tokens. The helpers use
 * WebCrypto only. The same code works in the Worker, in Astro
 * development, and in tests.
 *
 * The password hash uses PBKDF2-HMAC-SHA256 and a random salt for
 * the user. The system stores the salt and the iteration count with
 * the hash. A later cost increase keeps current passwords correct.
 *
 * A session token and a pending login token use 32 random bytes.
 * The cookie has the token in base64url form. D1 stores only the
 * SHA-256 hash.
 */

export const PBKDF2_ITERATIONS = 210_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;
const TOKEN_BYTES = 32;

const encoder = new TextEncoder();

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The function compares 2 strings with the same length in constant time. */
export function timingSafeEqual(a: string, b: string): boolean {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

async function pbkdf2(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    HASH_BITS,
  );
  return new Uint8Array(bits);
}

export interface PasswordRecord {
  password_hash: string;
  password_salt: string;
  password_iterations: number;
}

export async function hashPassword(
  password: string,
  iterations: number = PBKDF2_ITERATIONS,
): Promise<PasswordRecord> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await pbkdf2(password, salt, iterations);
  return {
    password_hash: bytesToBase64Url(hash),
    password_salt: bytesToBase64Url(salt),
    password_iterations: iterations,
  };
}

export async function verifyPassword(
  password: string,
  record: PasswordRecord,
): Promise<boolean> {
  try {
    const salt = base64UrlToBytes(record.password_salt);
    const hash = await pbkdf2(password, salt, record.password_iterations);
    return timingSafeEqual(bytesToBase64Url(hash), record.password_hash);
  } catch {
    return false;
  }
}

/** The function makes a random token for a session or a pending login. */
export function randomToken(): string {
  return bytesToBase64Url(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)));
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

/** The function returns an error message or null for a correct password. */
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < 10) {
    return 'Use a password with 10 characters or more.';
  }
  if (password.length > 200) return 'Use a password with 200 characters or fewer.';
  return null;
}

export function isValidEmail(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  );
}

export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}
