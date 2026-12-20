import { describe, expect, it, vi } from 'vitest';
import { app } from '../src/server/app';
import { hashPassword, verifyPassword, PBKDF2_ITERATIONS } from '../src/lib/crypto';
import { makeFormStartToken, checkFormStartToken } from '../src/lib/formtoken';
import { serveMedia, stripImageMetadata } from '../src/lib/images';
import { visibleSocialLinks } from '../src/lib/socials';
import { totpCode } from '../src/lib/totp';
import { verifyTurnstile } from '../src/lib/turnstile';
import { fakeEnv } from './helpers';
import type { AppEnv } from '../src/lib/types';

const ORIGIN = 'https://example.com';
const PASSWORD = 'a-long-enough-password';
const SETUP_TOKEN = 'test-setup-token-with-32-characters-or-more';

interface CallResult {
  status: number;
  json: any;
  cookies: Record<string, string>;
  headers: Headers;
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
    headers: response.headers,
  };
}

const post = (
  body: unknown,
  cookie?: string,
  ip?: string,
): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
  headers: {
    ...(cookie ? { cookie } : {}),
    ...(ip ? { 'cf-connecting-ip': ip } : {}),
  },
});

async function setupSite(env: AppEnv): Promise<string> {
  const setup = await call(
    env,
    '/auth/setup',
    post({ setupToken: SETUP_TOKEN, email: 'owner@example.com', password: PASSWORD }),
  );
  expect(setup.status).toBe(201);
  return `__Host-session=${setup.cookies['__Host-session']}`;
}

async function enrolAndConfirm(env: AppEnv, session: string) {
  const enrol = await call(env, '/admin/totp/enrol', post({ password: PASSWORD }, session));
  expect(enrol.status).toBe(200);
  const secret: string = enrol.json.secret;
  const confirm = await call(
    env,
    '/admin/totp/confirm',
    post({ code: await totpCode(secret), password: PASSWORD }, session),
  );
  expect(confirm.status).toBe(200);
  return {
    secret,
    session: `__Host-session=${confirm.cookies['__Host-session']}`,
    recoveryCodes: confirm.json.recovery_codes as string[],
  };
}

async function wrongCode(secret: string): Promise<string> {
  const valid = new Set([
    await totpCode(secret, Date.now() - 30_000),
    await totpCode(secret),
    await totpCode(secret, Date.now() + 30_000),
  ]);
  return ['000000', '111111', '222222', '333333'].find((c) => !valid.has(c))!;
}

describe('parallel attempt limits', () => {
  it('tests at most 5 parallel TOTP guesses', async () => {
    const env = fakeEnv();
    const session = await setupSite(env);
    const { secret } = await enrolAndConfirm(env, session);
    const login = await call(
      env,
      '/auth/login',
      post({ email: 'owner@example.com', password: PASSWORD }),
    );
    const pending = `__Host-pending_login=${login.cookies['__Host-pending_login']}`;
    const code = await wrongCode(secret);
    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        call(env, '/auth/login/totp', post({ code }, pending)),
      ),
    );
    // 4 guesses return 401. The 5th guess hits the limit with 429.
    expect(results.filter((r) => r.status === 401)).toHaveLength(4);
    expect(results.filter((r) => r.status === 429)).toHaveLength(16);
  });

  it('allows at most 5 parallel login guesses from 1 IP', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        call(
          env,
          '/auth/login',
          post(
            { email: 'owner@example.com', password: 'wrong-password-1' },
            undefined,
            '203.0.113.9',
          ),
        ),
      ),
    );
    expect(results.filter((r) => r.status === 401)).toHaveLength(5);
    expect(results.filter((r) => r.status === 429)).toHaveLength(15);
  });

  it('applies a global login limit across IP rotation', async () => {
    const env = fakeEnv();
    await setupSite(env);
    for (let i = 0; i < 10; i++) {
      const result = await call(
        env,
        '/auth/login',
        post(
          { email: 'owner@example.com', password: 'wrong-password-1' },
          undefined,
          `203.0.113.${i + 1}`,
        ),
      );
      expect(result.status).toBe(401);
    }
    const blocked = await call(
      env,
      '/auth/login',
      post(
        { email: 'owner@example.com', password: PASSWORD },
        undefined,
        '203.0.113.99',
      ),
    );
    expect(blocked.status).toBe(429);
  });
});

describe('setup protection', () => {
  it('rejects a short configured setup token', async () => {
    const env = fakeEnv({ SETUP_TOKEN: 'short' });
    const result = await call(
      env,
      '/auth/setup',
      post({ setupToken: 'short', email: 'o@example.com', password: PASSWORD }),
    );
    expect(result.status).toBe(503);
    expect(result.json.error.code).toBe('setup_token_weak');
  });

  it('rate limits setup token guesses', async () => {
    const env = fakeEnv();
    for (let i = 0; i < 5; i++) {
      const result = await call(
        env,
        '/auth/setup',
        post(
          { setupToken: 'wrong-token-value', email: 'o@example.com', password: PASSWORD },
          undefined,
          '203.0.113.5',
        ),
      );
      expect(result.status).toBe(403);
    }
    const blocked = await call(
      env,
      '/auth/setup',
      post(
        { setupToken: SETUP_TOKEN, email: 'o@example.com', password: PASSWORD },
        undefined,
        '203.0.113.5',
      ),
    );
    expect(blocked.status).toBe(429);
  });

  it('creates 1 admin row in a parallel setup race', async () => {
    const env = fakeEnv();
    const results = await Promise.all([
      call(
        env,
        '/auth/setup',
        post({ setupToken: SETUP_TOKEN, email: 'a@example.com', password: PASSWORD }),
      ),
      call(
        env,
        '/auth/setup',
        post({ setupToken: SETUP_TOKEN, email: 'b@example.com', password: PASSWORD }),
      ),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    const row = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM admin_users`,
    ).first<{ n: number }>();
    expect(row!.n).toBe(1);
  });
});

describe('headers, cache, and body limits', () => {
  it('sets security headers and cache rules', async () => {
    const env = fakeEnv();
    const settings = await call(env, '/settings');
    expect(settings.headers.get('content-security-policy')).toContain(
      "frame-ancestors 'none'",
    );
    expect(settings.headers.get('content-security-policy')).toContain(
      'https://challenges.cloudflare.com',
    );
    expect(settings.headers.get('x-content-type-options')).toBe('nosniff');
    expect(settings.headers.get('x-frame-options')).toBe('DENY');
    expect(settings.headers.get('strict-transport-security')).toContain('max-age=');
    expect(settings.headers.get('cache-control')).toContain('public, max-age=60');

    const admin = await call(env, '/admin/overview');
    expect(admin.status).toBe(401);
    expect(admin.headers.get('cache-control')).toBe('no-store');

    const health = await call(env, '/health');
    expect(health.json).toEqual({ ok: true });
  });

  it('rejects large JSON bodies with 413', async () => {
    const env = fakeEnv();
    const contact = await call(env, '/contact', {
      method: 'POST',
      body: JSON.stringify({ message: 'x'.repeat(40_000) }),
      headers: { 'content-type': 'application/json' },
    });
    expect(contact.status).toBe(413);
    const login = await call(env, '/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'o@example.com', password: 'x'.repeat(70_000) }),
      headers: { 'content-type': 'application/json' },
    });
    expect(login.status).toBe(413);
  });

  it('rejects a large upload body before parsing', async () => {
    const env = fakeEnv();
    const session = await setupSite(env);
    const form = new FormData();
    form.set('file', new Blob([new Uint8Array(11 * 1024 * 1024 + 1)]), 'big.jpg');
    const result = await call(env, '/admin/upload', {
      method: 'POST',
      body: form,
      headers: { cookie: session },
    });
    expect(result.status).toBe(413);
  });

  it('limits public lists to 500 rows', async () => {
    const env = fakeEnv();
    await call(env, '/settings');
    for (let i = 0; i < 501; i++) {
      await env.DB.prepare(
        `INSERT INTO books (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)`,
      )
        .bind(`book-${i}`, `Book ${i}`, '2026-01-01', '2026-01-01')
        .run();
    }
    const books = await call(env, '/books');
    expect(books.json.items).toHaveLength(500);
  });
});

describe('contact limits and signed start time', () => {
  it('counts validation failures and caps parallel messages', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const token = await makeFormStartToken(env.DB, Date.now() - 30_000);
    const valid = {
      name: 'A Reader',
      email: 'reader@example.com',
      subject: 'Hello',
      message: 'Hello, this is a genuine message for the owner.',
      website: '',
      form_token: token,
    };
    for (let i = 0; i < 5; i++) {
      const bad = await call(
        env,
        '/contact',
        post({ name: '', email: 'bad', message: 'short' }, undefined, '203.0.113.20'),
      );
      expect(bad.status).toBe(400);
    }
    const blocked = await call(
      env,
      '/contact',
      post(valid, undefined, '203.0.113.20'),
    );
    expect(blocked.status).toBe(429);

    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        call(
          env,
          '/contact',
          post(
            { ...valid, email: `reader${i}@example.com` },
            undefined,
            '203.0.113.21',
          ),
        ),
      ),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 429)).toHaveLength(7);
  });

  it('rejects missing and forged form tokens', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const base = {
      name: 'A Reader',
      email: 'reader@example.com',
      subject: 'Hello',
      message: 'Hello, this is a genuine message for the owner.',
      website: '',
    };
    const missing = await call(env, '/contact', post(base, undefined, '203.0.113.30'));
    expect(missing.json.error.code).toBe('spam_check');
    const forged = await call(
      env,
      '/contact',
      post(
        { ...base, form_token: `${Date.now() - 60_000}.forged` },
        undefined,
        '203.0.113.31',
      ),
    );
    expect(forged.json.error.code).toBe('spam_check');
    await expect(checkFormStartToken(env.DB, 'x.y')).resolves.toBeNull();
  });
});

describe('session and security action rules', () => {
  it('uses __Host- cookies and an idle timeout', async () => {
    const env = fakeEnv();
    const setup = await call(
      env,
      '/auth/setup',
      post({ setupToken: SETUP_TOKEN, email: 'owner@example.com', password: PASSWORD }),
    );
    const setCookie = setup.headers.getSetCookie().join(' ');
    expect(setCookie).toContain('__Host-session=');
    expect(setCookie).toContain('Secure');
    const session = `__Host-session=${setup.cookies['__Host-session']}`;
    await env.DB.prepare(`UPDATE sessions SET last_seen_at = ?`)
      .bind(new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString())
      .run();
    const me = await call(env, '/auth/me', { headers: { cookie: session } });
    expect(me.status).toBe(401);
  });

  it('rotates sessions after a password change', async () => {
    const env = fakeEnv();
    const first = await setupSite(env);
    const login = await call(
      env,
      '/auth/login',
      post({ email: 'owner@example.com', password: PASSWORD }),
    );
    const second = `__Host-session=${login.cookies['__Host-session']}`;
    const changed = await call(
      env,
      '/admin/change-password',
      post(
        { currentPassword: PASSWORD, newPassword: 'a-new-long-password' },
        first,
      ),
    );
    expect(changed.status).toBe(200);
    const fresh = `__Host-session=${changed.cookies['__Host-session']}`;
    expect((await call(env, '/auth/me', { headers: { cookie: first } })).status).toBe(401);
    expect((await call(env, '/auth/me', { headers: { cookie: second } })).status).toBe(401);
    expect((await call(env, '/auth/me', { headers: { cookie: fresh } })).status).toBe(200);
  });

  it('limits security actions and requires password at confirm', async () => {
    const env = fakeEnv();
    const session = await setupSite(env);
    const enrol = await call(env, '/admin/totp/enrol', post({ password: PASSWORD }, session));
    const secret: string = enrol.json.secret;
    const badPassword = await call(
      env,
      '/admin/totp/confirm',
      post({ code: await totpCode(secret), password: 'wrong-password-1' }, session),
    );
    expect(badPassword.status).toBe(401);
    // Expire the pending secret. Confirm then fails.
    await env.DB.prepare(
      `UPDATE admin_users SET totp_pending_expires_at = ?`,
    )
      .bind(new Date(Date.now() - 1000).toISOString())
      .run();
    const expired = await call(
      env,
      '/admin/totp/confirm',
      post({ code: await totpCode(secret), password: PASSWORD }, session),
    );
    expect(expired.status).toBe(400);
    const row = await env.DB.prepare(
      `SELECT totp_pending_secret FROM admin_users LIMIT 1`,
    ).first<{ totp_pending_secret: string | null }>();
    expect(row!.totp_pending_secret).toBeNull();
  });

  it('rate limits repeated security failures', async () => {
    const env = fakeEnv();
    const session = await setupSite(env);
    for (let i = 0; i < 5; i++) {
      const result = await call(
        env,
        '/admin/change-password',
        post(
          { currentPassword: 'wrong-password-1', newPassword: 'a-new-long-password' },
          session,
        ),
      );
      expect(result.status).toBe(401);
    }
    const blocked = await call(
      env,
      '/admin/change-password',
      post(
        { currentPassword: PASSWORD, newPassword: 'a-new-long-password' },
        session,
      ),
    );
    expect(blocked.status).toBe(429);
  });

  it('ends pending logins and old sessions after recovery replacement', async () => {
    const env = fakeEnv();
    const first = await setupSite(env);
    const { session, recoveryCodes } = await enrolAndConfirm(env, first);
    expect((await call(env, '/auth/me', { headers: { cookie: first } })).status).toBe(401);
    const login = await call(
      env,
      '/auth/login',
      post({ email: 'owner@example.com', password: PASSWORD }),
    );
    const pending = `__Host-pending_login=${login.cookies['__Host-pending_login']}`;
    const replaced = await call(
      env,
      '/admin/totp/recovery-codes',
      post({ password: PASSWORD, code: recoveryCodes[0] }, session),
    );
    expect(replaced.status).toBe(200);
    expect((await call(env, '/auth/me', { headers: { cookie: session } })).status).toBe(401);
    const totpAttempt = await call(
      env,
      '/auth/login/totp',
      post({ code: replaced.json.recovery_codes[0] }, pending),
    );
    expect(totpAttempt.status).toBe(401);
    expect(totpAttempt.json.error.code).toBe('no_pending_login');
  });

  it('fails enrolment without a long TOTP key', async () => {
    const env = fakeEnv({ TOTP_SECRET_KEY: 'short' });
    const session = await setupSite(env);
    const enrol = await call(env, '/admin/totp/enrol', post({ password: PASSWORD }, session));
    expect(enrol.status).toBe(503);
    expect(enrol.json.error.code).toBe('totp_key_missing');
  });
});

describe('password hashing', () => {
  it('chains PBKDF2 calls to 600000 iterations', async () => {
    const record = await hashPassword('correct horse battery');
    expect(record.password_iterations).toBe(PBKDF2_ITERATIONS);
    expect(record.password_kdf).toBe('pbkdf2-chained-v1');
    await expect(verifyPassword('correct horse battery', record)).resolves.toBe(true);
    await expect(verifyPassword('wrong password here', record)).resolves.toBe(false);
  });

  it('rehashes a legacy record after login', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const legacy = await hashPassword(PASSWORD, 1000);
    await env.DB.prepare(
      `UPDATE admin_users
       SET password_hash = ?, password_salt = ?, password_iterations = ?,
           password_kdf = NULL`,
    )
      .bind(legacy.password_hash, legacy.password_salt, 1000)
      .run();
    const login = await call(
      env,
      '/auth/login',
      post({ email: 'owner@example.com', password: PASSWORD }),
    );
    expect(login.status).toBe(200);
    const row = await env.DB.prepare(
      `SELECT password_iterations, password_kdf FROM admin_users LIMIT 1`,
    ).first<{ password_iterations: number; password_kdf: string }>();
    expect(row!.password_iterations).toBe(PBKDF2_ITERATIONS);
    expect(row!.password_kdf).toBe('pbkdf2-chained-v1');
  });
});

describe('media and upload safety', () => {
  it('strips EXIF data from JPEG, PNG, and WebP', () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
      0xff, 0xda, 0x00, 0x02, 0x01, 0x02, 0xff, 0xd9,
    ]);
    const strippedJpeg = stripImageMetadata(jpeg, 'image/jpeg');
    expect(new TextDecoder().decode(strippedJpeg)).not.toContain('Exif');

    const pngChunk = (type: string, data: number[]) => {
      const out = new Uint8Array(12 + data.length);
      out[3] = data.length;
      out.set(new TextEncoder().encode(type), 4);
      out.set(data, 8);
      return out;
    };
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ...pngChunk('IHDR', [0, 0, 0, 1]),
      ...pngChunk('eXIf', [1, 2, 3, 4]),
      ...pngChunk('IEND', []),
    ]);
    const strippedPng = stripImageMetadata(png, 'image/png');
    expect(new TextDecoder().decode(strippedPng)).not.toContain('eXIf');
    expect(new TextDecoder().decode(strippedPng)).toContain('IHDR');

    const webpChunk = (type: string, data: number[]) => {
      const out = new Uint8Array(8 + data.length + (data.length % 2));
      out.set(new TextEncoder().encode(type), 0);
      out[4] = data.length;
      out.set(data, 8);
      return out;
    };
    const chunks = [...webpChunk('VP8 ', [1, 2]), ...webpChunk('EXIF', [3, 4])];
    const webp = new Uint8Array(12 + chunks.length);
    webp.set(new TextEncoder().encode('RIFF'), 0);
    webp.set(new TextEncoder().encode('WEBP'), 8);
    webp.set(chunks, 12);
    const strippedWebp = stripImageMetadata(webp, 'image/webp');
    expect(new TextDecoder().decode(strippedWebp)).not.toContain('EXIF');
    expect(new TextDecoder().decode(strippedWebp)).toContain('VP8');
  });

  it('normalizes upload type and serves SVG with a sandbox CSP', async () => {
    const env = fakeEnv();
    const session = await setupSite(env);
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe1, 0x00, 0x08,
      0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
      0xff, 0xda, 0x00, 0x02, 0x01, 0xff, 0xd9,
    ]);
    const form = new FormData();
    form.set('file', new File([jpeg], 'photo.jpg', { type: 'IMAGE/JPEG' }));
    form.set('folder', 'drawings');
    const upload = await call(env, '/admin/upload', {
      method: 'POST',
      body: form,
      headers: { cookie: session },
    });
    expect(upload.status).toBe(201);
    expect(upload.json.content_type).toBe('image/jpeg');
    const stored = (env.MEDIA as any).store.get(upload.json.key);
    expect(new TextDecoder().decode(stored.bytes)).not.toContain('Exif');

    await env.MEDIA.put('drawings/x.svg', '<svg></svg>', {
      httpMetadata: { contentType: 'IMAGE/SVG+XML' },
    });
    const media = await serveMedia(
      env,
      'drawings/x.svg',
      new Request('https://example.com/media/drawings/x.svg'),
    );
    expect(media.headers.get('content-type')).toBe('image/svg+xml');
    expect(media.headers.get('content-security-policy')).toContain('sandbox');

    await env.MEDIA.put('private/secret.txt', 'secret', {
      httpMetadata: { contentType: 'text/plain' },
    });
    const privateObject = await serveMedia(
      env,
      'private/secret.txt',
      new Request('https://example.com/media/private/secret.txt'),
    );
    expect(privateObject.status).toBe(404);
  });
});

describe('turnstile and social link checks', () => {
  const env = {
    TURNSTILE_SITE_KEY: 'site-key',
    TURNSTILE_SECRET_KEY: 'secret-key',
  };

  it('rejects hostname and action mismatches', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, hostname: 'other.example', action: 'login' }),
    }));
    const result = await verifyTurnstile(env, 'token', '', fetchMock as never, {
      hostname: 'example.com',
      action: 'contact',
    });
    expect(result).toEqual({ ok: false, reason: 'rejected' });
    const init = (fetchMock.mock.calls[0] as unknown[])[1] as { signal?: unknown };
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('filters unsafe social schemes on read', async () => {
    expect(
      visibleSocialLinks([
        { label: 'Bad', url: 'javascript:alert(1)' },
        { label: 'Good', url: 'https://example.com/' },
      ]),
    ).toHaveLength(1);
    const appEnv = fakeEnv();
    await call(appEnv, '/settings');
    await appEnv.DB.prepare(
      `INSERT INTO settings (key, value, is_demo, updated_at) VALUES (?, ?, 0, ?)`,
    )
      .bind(
        'social_links',
        JSON.stringify([
          { label: 'Bad', url: 'javascript:alert(1)' },
          { label: 'Good', url: 'https://example.com/' },
        ]),
        new Date().toISOString(),
      )
      .run();
    const settings = await call(appEnv, '/settings');
    expect(settings.json.settings.social_links).toHaveLength(1);
    expect(settings.json.settings.social_links[0].label).toBe('Good');
  });
});

describe('demo reseed confirmation', () => {
  it('needs confirmation to replace settings', async () => {
    const env = fakeEnv();
    const session = await setupSite(env);
    const cleared = await call(
      env,
      '/admin/demo/clear',
      post({ confirm: 'CLEAR DEMO' }, session),
    );
    expect(cleared.status).toBe(200);
    const edited = await call(env, '/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ display_name: 'Real Person' }),
      headers: { cookie: session },
    });
    expect(edited.status).toBe(200);
    const refused = await call(
      env,
      '/admin/demo/reseed',
      post({ settings: true }, session),
    );
    expect(refused.status).toBe(400);
    const reseeded = await call(env, '/admin/demo/reseed', post({}, session));
    expect(reseeded.status).toBe(200);
    expect(reseeded.json.settings.display_name).toBe('Real Person');
  });
});
