import { describe, expect, it } from 'vitest';
import { app } from '../src/server/app';
import {
  base32Decode,
  base32Encode,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  hotp,
  normaliseRecoveryCode,
  otpauthUrl,
  protectSecret,
  totpCode,
  unprotectSecret,
  verifyTotp,
} from '../src/lib/totp';
import { fakeEnv } from './helpers';
import type { AppEnv } from '../src/lib/types';

const ORIGIN = 'https://example.com';
const PASSWORD = 'a-long-enough-password';

interface CallResult {
  status: number;
  json: any;
  cookies: Record<string, string>;
}

async function call(
  env: AppEnv,
  path: string,
  init: RequestInit = {},
): Promise<CallResult> {
  const headers = new Headers(init.headers);
  headers.set('origin', ORIGIN);
  if (init.body && typeof init.body === 'string') {
    headers.set('content-type', 'application/json');
  }
  const response = await app.request(`${ORIGIN}${path}`, { ...init, headers }, env);
  const cookies: Record<string, string> = {};
  for (const header of response.headers.getSetCookie()) {
    const pair = header.split(';')[0];
    const eq = pair.indexOf('=');
    if (eq > 0) cookies[pair.slice(0, eq)] = pair.slice(eq + 1);
  }
  return {
    status: response.status,
    json: await response.json().catch(() => null),
    cookies,
  };
}

const post = (body: unknown, cookie?: string): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
  headers: cookie ? { cookie } : {},
});

async function setupAndEnrol(env: AppEnv) {
  const setup = await call(
    env,
    '/auth/setup',
    post({ setupToken: 'test-setup-token', email: 'owner@example.com', password: PASSWORD }),
  );
  expect(setup.status).toBe(201);
  const session = `session=${setup.cookies.session}`;
  const enrol = await call(env, '/admin/totp/enrol', post({ password: PASSWORD }, session));
  expect(enrol.status).toBe(200);
  const secret: string = enrol.json.secret;
  const confirmCode = await totpCode(secret);
  const confirm = await call(env, '/admin/totp/confirm', post({ code: confirmCode }, session));
  expect(confirm.status).toBe(200);
  return {
    session,
    secret,
    confirmCode,
    recoveryCodes: confirm.json.recovery_codes as string[],
  };
}

async function loginToChallenge(env: AppEnv) {
  const login = await call(
    env,
    '/auth/login',
    post({ email: 'owner@example.com', password: PASSWORD }),
  );
  expect(login.status).toBe(200);
  expect(login.json.totp_required).toBe(true);
  // No session is granted by the password alone.
  expect(login.cookies.session ?? '').toBe('');
  expect(login.cookies.pending_login).toBeTruthy();
  return `pending_login=${login.cookies.pending_login}`;
}

describe('TOTP primitives', () => {
  it('matches RFC 4226 HOTP vectors', async () => {
    const secret = new TextEncoder().encode('12345678901234567890');
    const expected = [
      '755224', '287082', '359152', '969429', '338314',
      '254676', '287922', '162583', '399871', '520489',
    ];
    for (let counter = 0; counter < expected.length; counter++) {
      await expect(hotp(secret, counter)).resolves.toBe(expected[counter]);
    }
  });

  it('matches RFC 6238 TOTP vectors (SHA-1, 8 digits)', async () => {
    const secret = base32Encode(new TextEncoder().encode('12345678901234567890'));
    expect(secret).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    const vectors: [number, string][] = [
      [59, '94287082'],
      [1111111109, '07081804'],
      [1111111111, '14050471'],
      [1234567890, '89005924'],
      [2000000000, '69279037'],
      [20000000000, '65353130'],
    ];
    for (const [seconds, code] of vectors) {
      await expect(totpCode(secret, seconds * 1000, 8)).resolves.toBe(code);
    }
  });

  it('round-trips base32 and generates 160 bit secrets', () => {
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    expect(base32Decode(base32Encode(bytes))).toEqual(bytes);
    expect(generateTotpSecret()).toHaveLength(32);
    expect(base32Decode('jbsw y3dp-eb3w')).toEqual(base32Decode('JBSWY3DPEB3W'));
  });

  it('accepts one step of drift and rejects older codes', async () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const previous = await totpCode(secret, now - 30_000);
    const next = await totpCode(secret, now + 30_000);
    const stale = await totpCode(secret, now - 90_000);
    await expect(verifyTotp(secret, previous, now)).resolves.not.toBeNull();
    await expect(verifyTotp(secret, next, now)).resolves.not.toBeNull();
    await expect(verifyTotp(secret, stale, now)).resolves.toBeNull();
    await expect(verifyTotp(secret, '12345', now)).resolves.toBeNull();
    await expect(verifyTotp(secret, 'abcdef', now)).resolves.toBeNull();
  });

  it('builds an otpauth URL authenticator apps understand', () => {
    const url = otpauthUrl({
      issuer: 'Sample Person',
      account: 'owner@example.com',
      secret: 'JBSWY3DPEHPK3PXP',
    });
    expect(url.startsWith('otpauth://totp/')).toBe(true);
    const parsed = new URL(url);
    expect(parsed.searchParams.get('secret')).toBe('JBSWY3DPEHPK3PXP');
    expect(parsed.searchParams.get('issuer')).toBe('Sample Person');
    expect(parsed.searchParams.get('algorithm')).toBe('SHA1');
    expect(parsed.searchParams.get('digits')).toBe('6');
    expect(parsed.searchParams.get('period')).toBe('30');
  });

  it('generates distinct recovery codes and hashes them normalised', async () => {
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    for (const code of codes) expect(code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    const hash = await hashRecoveryCode(codes[0]);
    await expect(hashRecoveryCode(codes[0].toLowerCase().replace(/-/g, ' '))).resolves.toBe(hash);
    expect(normaliseRecoveryCode('ab-cd 12')).toBe('ABCD12');
  });

  it('encrypts the stored secret when a key is configured', async () => {
    const secret = generateTotpSecret();
    const stored = await protectSecret(secret, 'a-long-random-key-material');
    expect(stored.startsWith('enc:v1:')).toBe(true);
    expect(stored).not.toContain(secret);
    await expect(unprotectSecret(stored, 'a-long-random-key-material')).resolves.toBe(secret);
    await expect(unprotectSecret(stored, 'wrong-key')).rejects.toThrow();
    await expect(unprotectSecret(stored, undefined)).rejects.toThrow();
    // Without a key the secret is stored plain, and reads back plain.
    await expect(protectSecret(secret, undefined)).resolves.toBe(secret);
    await expect(unprotectSecret(secret, 'any-key')).resolves.toBe(secret);
  });
});

describe('TOTP enrolment and login challenge', () => {
  it('enrols, challenges at login, rejects replays, accepts recovery codes once', async () => {
    const env = fakeEnv();
    const setup = await call(
      env,
      '/auth/setup',
      post({ setupToken: 'test-setup-token', email: 'owner@example.com', password: PASSWORD }),
    );
    const session = `session=${setup.cookies.session}`;

    const badEnrol = await call(
      env,
      '/admin/totp/enrol',
      post({ password: 'wrong-password-1' }, session),
    );
    expect(badEnrol.status).toBe(401);

    const enrol = await call(env, '/admin/totp/enrol', post({ password: PASSWORD }, session));
    expect(enrol.status).toBe(200);
    expect(enrol.json.otpauth_url).toContain('otpauth://totp/');
    const secret: string = enrol.json.secret;

    const wrongConfirm = await call(
      env,
      '/admin/totp/confirm',
      post({ code: '000000' }, session),
    );
    expect(wrongConfirm.status).toBe(401);

    const confirmCode = await totpCode(secret);
    const confirm = await call(env, '/admin/totp/confirm', post({ code: confirmCode }, session));
    expect(confirm.status).toBe(200);
    expect(confirm.json.recovery_codes).toHaveLength(10);
    expect(confirm.json.security.totp_enabled).toBe(true);
    expect(confirm.json.security.recovery_codes_remaining).toBe(10);
    const recoveryCodes: string[] = confirm.json.recovery_codes;

    // Recovery codes are hashed at rest, never stored in plain text.
    const stored = await env.DB.prepare(
      `SELECT code_hash FROM recovery_codes LIMIT 1`,
    ).first<{ code_hash: string }>();
    expect(recoveryCodes).not.toContain(stored!.code_hash);
    expect(stored!.code_hash).toMatch(/^[0-9a-f]{64}$/);

    await call(env, '/auth/logout', post({}, session));

    // Password alone: challenge, no session, pending state visible.
    const pending = await loginToChallenge(env);
    const status = await call(env, '/auth/status', { headers: { cookie: pending } });
    expect(status.json.authenticated).toBe(false);
    expect(status.json.totp_pending).toBe(true);
    const me = await call(env, '/auth/me', { headers: { cookie: pending } });
    expect(me.status).toBe(401);

    // The enrolment code cannot be replayed at login.
    const replay = await call(env, '/auth/login/totp', post({ code: confirmCode }, pending));
    expect(replay.status).toBe(401);

    // The next step's code (inside drift) completes the login.
    const nextCode = await totpCode(secret, Date.now() + 30_000);
    const done = await call(env, '/auth/login/totp', post({ code: nextCode }, pending));
    expect(done.status).toBe(200);
    expect(done.cookies.session).toBeTruthy();
    const meAfter = await call(env, '/auth/me', {
      headers: { cookie: `session=${done.cookies.session}` },
    });
    expect(meAfter.json.admin.email).toBe('owner@example.com');

    // Recovery code login works exactly once per code.
    await call(env, '/auth/logout', post({}, `session=${done.cookies.session}`));
    const pending2 = await loginToChallenge(env);
    const recovered = await call(
      env,
      '/auth/login/totp',
      post({ code: recoveryCodes[0] }, pending2),
    );
    expect(recovered.status).toBe(200);
    expect(recovered.json.recovery_code_used).toBe(true);
    expect(recovered.json.recovery_codes_remaining).toBe(9);

    await call(env, '/auth/logout', post({}, `session=${recovered.cookies.session}`));
    const pending3 = await loginToChallenge(env);
    const reuse = await call(
      env,
      '/auth/login/totp',
      post({ code: recoveryCodes[0] }, pending3),
    );
    expect(reuse.status).toBe(401);
    const second = await call(
      env,
      '/auth/login/totp',
      post({ code: recoveryCodes[1] }, pending3),
    );
    expect(second.status).toBe(200);
  });

  it('rate limits wrong codes and destroys the pending login', async () => {
    const env = fakeEnv();
    const { session } = await setupAndEnrol(env);
    await call(env, '/auth/logout', post({}, session));
    const pending = await loginToChallenge(env);
    let lastStatus = 0;
    for (let i = 0; i < 5; i++) {
      const result = await call(env, '/auth/login/totp', post({ code: '000000' }, pending));
      lastStatus = result.status;
    }
    expect(lastStatus).toBe(429);
    const after = await call(env, '/auth/login/totp', post({ code: '000000' }, pending));
    expect(after.status).toBe(401);
    expect(after.json.error.code).toBe('no_pending_login');
  });

  it('disables only with password plus a valid code, then login is password only', async () => {
    const env = fakeEnv();
    const { session, recoveryCodes } = await setupAndEnrol(env);

    const badPassword = await call(
      env,
      '/admin/totp/disable',
      post({ password: 'wrong-password-1', code: recoveryCodes[0] }, session),
    );
    expect(badPassword.status).toBe(401);

    const badCode = await call(
      env,
      '/admin/totp/disable',
      post({ password: PASSWORD, code: '000000' }, session),
    );
    expect(badCode.status).toBe(401);

    const disabled = await call(
      env,
      '/admin/totp/disable',
      post({ password: PASSWORD, code: recoveryCodes[0] }, session),
    );
    expect(disabled.status).toBe(200);
    expect(disabled.json.security.totp_enabled).toBe(false);
    expect(disabled.json.security.recovery_codes_remaining).toBe(0);

    await call(env, '/auth/logout', post({}, `session=${disabled.cookies.session}`));
    const login = await call(
      env,
      '/auth/login',
      post({ email: 'owner@example.com', password: PASSWORD }),
    );
    expect(login.status).toBe(200);
    expect(login.json.totp_required).toBe(false);
    expect(login.cookies.session).toBeTruthy();
  });

  it('regenerates recovery codes with password plus code, old codes die', async () => {
    const env = fakeEnv();
    const { session, secret, recoveryCodes } = await setupAndEnrol(env);
    const code = await totpCode(secret, Date.now() + 30_000);
    const regenerated = await call(
      env,
      '/admin/totp/recovery-codes',
      post({ password: PASSWORD, code }, session),
    );
    expect(regenerated.status).toBe(200);
    expect(regenerated.json.recovery_codes).toHaveLength(10);
    expect(regenerated.json.recovery_codes).not.toContain(recoveryCodes[0]);

    await call(env, '/auth/logout', post({}, session));
    const pending = await loginToChallenge(env);
    const oldCode = await call(
      env,
      '/auth/login/totp',
      post({ code: recoveryCodes[0] }, pending),
    );
    expect(oldCode.status).toBe(401);
    const newCode = await call(
      env,
      '/auth/login/totp',
      post({ code: regenerated.json.recovery_codes[0] }, pending),
    );
    expect(newCode.status).toBe(200);
  });

  it('stores the secret encrypted when TOTP_SECRET_KEY is set, login still works', async () => {
    const env = fakeEnv({ TOTP_SECRET_KEY: 'test-encryption-key-material' });
    const { session, secret } = await setupAndEnrol(env);
    const row = await env.DB.prepare(
      `SELECT totp_secret FROM admin_users LIMIT 1`,
    ).first<{ totp_secret: string }>();
    expect(row!.totp_secret.startsWith('enc:v1:')).toBe(true);
    expect(row!.totp_secret).not.toContain(secret);

    await call(env, '/auth/logout', post({}, session));
    const pending = await loginToChallenge(env);
    const code = await totpCode(secret, Date.now() + 30_000);
    const done = await call(env, '/auth/login/totp', post({ code }, pending));
    expect(done.status).toBe(200);
  });
});
