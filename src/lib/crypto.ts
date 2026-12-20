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

export const PBKDF2_ITERATIONS = 600_000;
// Cloudflare Workers rejects 1 PBKDF2 call over 100000 iterations.
// The code chains calls of 100000 iterations or fewer.
// The total work is the stored iteration count.
export const PBKDF2_MAX_CALL_ITERATIONS = 100_000;
export const PASSWORD_KDF = 'pbkdf2-chained-v1';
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
  /** Null means a legacy single-call record. */
  password_kdf?: string | null;
}

async function pbkdf2Chained(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  let remaining = iterations;
  let material = password;
  let out: Uint8Array = new Uint8Array(0);
  while (remaining > 0) {
    const chunk = Math.min(remaining, PBKDF2_MAX_CALL_ITERATIONS);
    out = await pbkdf2(material, salt, chunk);
    material = bytesToBase64Url(out);
    remaining -= chunk;
  }
  return out;
}

/** The function reports a record with less than the current cost. */
export function passwordNeedsRehash(record: PasswordRecord): boolean {
  return (
    record.password_kdf !== PASSWORD_KDF ||
    record.password_iterations < PBKDF2_ITERATIONS
  );
}

export async function hashPassword(
  password: string,
  iterations: number = PBKDF2_ITERATIONS,
): Promise<PasswordRecord> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await pbkdf2Chained(password, salt, iterations);
  return {
    password_hash: bytesToBase64Url(hash),
    password_salt: bytesToBase64Url(salt),
    password_iterations: iterations,
    password_kdf: PASSWORD_KDF,
  };
}

export async function verifyPassword(
  password: string,
  record: PasswordRecord,
): Promise<boolean> {
  try {
    const salt = base64UrlToBytes(record.password_salt);
    const hash =
      record.password_kdf === PASSWORD_KDF
        ? await pbkdf2Chained(password, salt, record.password_iterations)
        : await pbkdf2(password, salt, record.password_iterations);
    return timingSafeEqual(bytesToBase64Url(hash), record.password_hash);
  } catch {
    return false;
  }
}

const DUMMY_RECORD: PasswordRecord = {
  password_hash: bytesToBase64Url(new Uint8Array(32)),
  password_salt: bytesToBase64Url(new Uint8Array(SALT_BYTES)),
  password_iterations: PBKDF2_ITERATIONS,
  password_kdf: PASSWORD_KDF,
};

/**
 * The function runs the same password work for an unknown email.
 * Response time then reveals no account existence.
 */
export async function dummyPasswordCheck(password: string): Promise<void> {
  await verifyPassword(password, DUMMY_RECORD);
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

/** The function signs text with HMAC-SHA256. The result is base64url. */
export async function hmacSha256Base64Url(
  keyMaterial: string,
  text: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(keyMaterial),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(text));
  return bytesToBase64Url(new Uint8Array(signature));
}
