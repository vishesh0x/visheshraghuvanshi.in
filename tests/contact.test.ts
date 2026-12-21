import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/server/app';
import { fakeEnv } from './helpers';
import type { AppEnv } from '../src/lib/types';
import { makeFormStartToken } from '../src/lib/formtoken';

const ORIGIN = 'https://example.com';

// Cloudflare publishes these Turnstile test keys.
const ALWAYS_PASS = {
  TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
  TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
};
const ALWAYS_FAIL = {
  TURNSTILE_SITE_KEY: '2x00000000000000000000AB',
  TURNSTILE_SECRET_KEY: '2x0000000000000000000000000000000AA',
};

async function call(
  env: AppEnv,
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; json: any; cookie: string | null }> {
  const headers = new Headers(init.headers);
  headers.set('origin', ORIGIN);
  if (init.body && typeof init.body === 'string') {
    headers.set('content-type', 'application/json');
  }
  const response = await app.request(`${ORIGIN}${path}`, { ...init, headers }, env);
  const setCookie = response.headers.get('set-cookie');
  return {
    status: response.status,
    json: await response.json().catch(() => null),
    cookie: setCookie ? setCookie.split(';')[0] : null,
  };
}

const post = (body: unknown, cookie?: string): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
  headers: cookie ? { cookie } : {},
});

const VALID_MESSAGE = {
  name: 'A Reader',
  email: 'reader@example.com',
  subject: 'About the sketchbook',
  message: 'Hello, I enjoyed the drawings and wanted to say so properly.',
  website: '',
  form_token: '',
};

async function setupSite(env: AppEnv) {
  const result = await call(
    env,
    '/auth/setup',
    post({
      setupToken: 'test-setup-token-with-32-characters-or-more',
      email: 'owner@example.com',
      password: 'a-long-enough-password',
    }),
  );
  expect(result.status).toBe(201);
  VALID_MESSAGE.form_token = await makeFormStartToken(
    env.DB,
    Date.now() - 30_000,
  );
  return result.cookie!;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('contact form submission', () => {
  it('stores a valid message in the inbox, unread', async () => {
    const env = fakeEnv();
    const cookie = await setupSite(env);
    const sent = await call(env, '/contact', post(VALID_MESSAGE));
    expect(sent.status).toBe(201);
    expect(sent.json.ok).toBe(true);

    const inbox = await call(env, '/admin/inbox', { headers: { cookie } });
    expect(inbox.status).toBe(200);
    // The result contains the sample message and the real message.
    expect(inbox.json.counts.total).toBe(2);
    expect(inbox.json.counts.unread).toBe(2);
    const real = inbox.json.items.find((item: any) => !item.is_demo);
    expect(real.name).toBe('A Reader');
    expect(real.status).toBe('unread');
    const dummy = inbox.json.items.find((item: any) => item.is_demo);
    expect(dummy.subject).toContain('Sample message');
  });

  it('rejects invalid fields with field led details', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const bad = await call(
      env,
      '/contact',
      post({ name: '', email: 'not-an-email', subject: '', message: 'short' }),
    );
    expect(bad.status).toBe(400);
    expect(bad.json.error.code).toBe('validation');
    const details = bad.json.error.details.join(' ');
    expect(details).toContain('name is required');
    expect(details).toContain('email must be a valid email address');
    expect(details).toContain('message must be at least 10 characters');

    const tooLong = await call(
      env,
      '/contact',
      post({ ...VALID_MESSAGE, message: 'x'.repeat(5001) }),
    );
    expect(tooLong.status).toBe(400);
  });

  it('rejects honeypot, link stuffing and instant submissions as spam', async () => {
    const env = fakeEnv();
    const cookie = await setupSite(env);
    const honeypot = await call(
      env,
      '/contact',
      post({ ...VALID_MESSAGE, website: 'https://spam.example' }),
    );
    expect(honeypot.status).toBe(400);
    expect(honeypot.json.error.code).toBe('spam_check');

    const links = await call(
      env,
      '/contact',
      post({
        ...VALID_MESSAGE,
        message:
          'see https://a.example https://b.example https://c.example https://d.example now please',
      }),
    );
    expect(links.status).toBe(400);
    expect(links.json.error.code).toBe('spam_check');

    const instant = await call(
      env,
      '/contact',
      post({ ...VALID_MESSAGE, form_token: await makeFormStartToken(env.DB) }),
    );
    expect(instant.status).toBe(400);
    expect(instant.json.error.code).toBe('spam_check');

    const inbox = await call(env, '/admin/inbox', { headers: { cookie } });
    // Only the sample message is stored.
    expect(inbox.json.counts.total).toBe(1);
  });

  it('rate limits after five attempts from one connection', async () => {
    const env = fakeEnv();
    await setupSite(env);
    let lastStatus = 0;
    for (let i = 0; i < 6; i++) {
      const result = await call(env, '/contact', post(VALID_MESSAGE));
      lastStatus = result.status;
      if (i < 5) expect(result.status).toBe(201);
    }
    expect(lastStatus).toBe(429);
  });

  it('refuses submissions when the owner switches the form off', async () => {
    const env = fakeEnv();
    const cookie = await setupSite(env);
    const off = await call(env, '/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ contact_form_enabled: false }),
      headers: { cookie },
    });
    expect(off.json.settings.contact_form_enabled).toBe(false);
    const sent = await call(env, '/contact', post(VALID_MESSAGE));
    expect(sent.status).toBe(403);
    expect(sent.json.error.code).toBe('contact_disabled');

    const on = await call(env, '/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ contact_form_enabled: true }),
      headers: { cookie },
    });
    expect(on.json.settings.contact_form_enabled).toBe(true);
    expect((await call(env, '/contact', post(VALID_MESSAGE))).status).toBe(201);
  });
});

describe('dashboard inbox', () => {
  it('requires auth for every inbox endpoint', async () => {
    const env = fakeEnv();
    await setupSite(env);
    expect((await call(env, '/admin/inbox')).status).toBe(401);
    expect((await call(env, '/admin/inbox/some-id')).status).toBe(401);
    expect(
      (
        await call(env, '/admin/inbox/some-id', {
          method: 'PATCH',
          body: JSON.stringify({ status: 'read' }),
        })
      ).status,
    ).toBe(401);
    expect(
      (await call(env, '/admin/inbox/some-id', { method: 'DELETE' })).status,
    ).toBe(401);
  });

  it('reads, marks unread, archives and deletes a message', async () => {
    const env = fakeEnv();
    const cookie = await setupSite(env);
    await call(env, '/contact', post(VALID_MESSAGE));
    const inbox = await call(env, '/admin/inbox', { headers: { cookie } });
    const real = inbox.json.items.find((item: any) => !item.is_demo);

    const patch = (status: string) =>
      call(env, `/admin/inbox/${real.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
        headers: { cookie },
      });

    const read = await patch('read');
    expect(read.json.item.status).toBe('read');
    expect(read.json.counts.unread).toBe(1); // The sample message is unread.

    const unread = await patch('unread');
    expect(unread.json.item.status).toBe('unread');

    const archived = await patch('archived');
    expect(archived.json.item.status).toBe('archived');
    expect(archived.json.counts.archived).toBe(1);

    const defaultList = await call(env, '/admin/inbox', { headers: { cookie } });
    expect(defaultList.json.items.map((item: any) => item.id)).not.toContain(real.id);
    const archivedList = await call(env, '/admin/inbox?status=archived', {
      headers: { cookie },
    });
    expect(archivedList.json.items).toHaveLength(1);

    const badStatus = await patch('trashed');
    expect(badStatus.status).toBe(400);

    const deleted = await call(env, `/admin/inbox/${real.id}`, {
      method: 'DELETE',
      headers: { cookie },
    });
    expect(deleted.status).toBe(200);
    expect(deleted.json.counts.total).toBe(1);
    expect(
      (await call(env, `/admin/inbox/${real.id}`, { headers: { cookie } })).status,
    ).toBe(404);
  });

  it('clear-demo removes the dummy message and keeps real ones', async () => {
    const env = fakeEnv();
    const cookie = await setupSite(env);
    await call(env, '/contact', post(VALID_MESSAGE));
    const overview = await call(env, '/admin/overview', { headers: { cookie } });
    expect(overview.json.demo.contact_messages).toBe(1);
    expect(overview.json.inbox.unread).toBe(2);
    expect(overview.json.turnstile.state).toBe('off');

    const cleared = await call(
      env,
      '/admin/demo/clear',
      post({ confirm: 'CLEAR DEMO' }, cookie),
    );
    expect(cleared.json.demo.contact_messages).toBe(0);
    const inbox = await call(env, '/admin/inbox?status=all', {
      headers: { cookie },
    });
    expect(inbox.json.items).toHaveLength(1);
    expect(inbox.json.items[0].is_demo).toBe(false);
  });
});

describe('settings for socials, contact and legal text', () => {
  it('seeds sample socials and starter legal text, all editable', async () => {
    const env = fakeEnv();
    const cookie = await setupSite(env);
    const settings = await call(env, '/settings');
    const links = settings.json.settings.social_links;
    expect(links.map((link: any) => link.kind)).toEqual([
      'instagram',
      'github',
      'x',
      'linkedin',
      'youtube',
      'email',
      'website',
    ]);
    expect(links.every((link: any) => link.label.includes('Sample'))).toBe(true);
    expect(settings.json.settings.privacy_text).toContain('contact');
    expect(settings.json.settings.privacy_text).toContain('{{contact_email}}');
    expect(settings.json.settings.terms_text).toContain('These terms are for the personal site');
    expect(settings.json.turnstile.state).toBe('off');
    expect(settings.json.turnstile.site_key).toBeNull();

    const edited = await call(env, '/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        social_links: [
          { label: 'Instagram', url: 'https://instagram.com/real', kind: 'instagram' },
          { label: 'My website', url: 'https://example.com/', kind: 'website' },
          { label: '', url: '', kind: 'x' },
        ],
        contact_email: 'Me@Example.com',
        contact_intro: 'Example contact introduction.',
        privacy_text: 'Example privacy text.',
        terms_text: 'Example terms text.',
      }),
      headers: { cookie },
    });
    expect(edited.status).toBe(200);
    // The API deletes the empty platform row.
    expect(edited.json.settings.social_links).toHaveLength(2);
    expect(edited.json.settings.contact_email).toBe('me@example.com');
    expect(edited.json.settings.privacy_text).toBe('Example privacy text.');

    const badEmail = await call(env, '/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ contact_email: 'not-an-email' }),
      headers: { cookie },
    });
    expect(badEmail.status).toBe(400);
  });
});

describe('Turnstile on contact and login', () => {
  function mockSiteverify(success: boolean, action = 'contact') {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success, hostname: 'example.com', action }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  it('accepts a verified token with the always-pass test keys', async () => {
    const env = fakeEnv({ ...ALWAYS_PASS });
    await setupSite(env);
    const fetchMock = mockSiteverify(true);
    const sent = await call(
      env,
      '/contact',
      post({ ...VALID_MESSAGE, turnstile_token: 'test-token' }),
    );
    expect(sent.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, any];
    expect(url).toContain('challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(init.body.get('secret')).toBe(ALWAYS_PASS.TURNSTILE_SECRET_KEY);
    expect(init.body.get('response')).toBe('test-token');

    const settings = await call(env, '/settings');
    expect(settings.json.turnstile.state).toBe('on');
    expect(settings.json.turnstile.site_key).toBe(ALWAYS_PASS.TURNSTILE_SITE_KEY);
  });

  it('rejects failed and missing tokens with the always-fail test keys', async () => {
    const env = fakeEnv({ ...ALWAYS_FAIL });
    const cookie = await setupSite(env);
    mockSiteverify(false);
    const failed = await call(
      env,
      '/contact',
      post({ ...VALID_MESSAGE, turnstile_token: 'test-token' }),
    );
    expect(failed.status).toBe(403);
    expect(failed.json.error.code).toBe('captcha_failed');

    const missing = await call(env, '/contact', post(VALID_MESSAGE));
    expect(missing.status).toBe(403);
    expect(missing.json.error.code).toBe('captcha_failed');

    const inbox = await call(env, '/admin/inbox', { headers: { cookie } });
    expect(inbox.json.counts.total).toBe(1); // Only the sample message exists.
  });

  it('never fails open when siteverify cannot be reached', async () => {
    const env = fakeEnv({ ...ALWAYS_PASS });
    await setupSite(env);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down');
      }),
    );
    const sent = await call(
      env,
      '/contact',
      post({ ...VALID_MESSAGE, turnstile_token: 'test-token' }),
    );
    expect(sent.status).toBe(403);
    expect(sent.json.error.code).toBe('captcha_failed');
  });

  it('fails closed when only one Turnstile key is set', async () => {
    const env = fakeEnv({ TURNSTILE_SITE_KEY: ALWAYS_PASS.TURNSTILE_SITE_KEY });
    const cookie = await setupSite(env);
    const sent = await call(
      env,
      '/contact',
      post({ ...VALID_MESSAGE, turnstile_token: 'test-token' }),
    );
    expect(sent.status).toBe(503);
    expect(sent.json.error.code).toBe('captcha_misconfigured');
    const overview = await call(env, '/admin/overview', { headers: { cookie } });
    expect(overview.json.turnstile.state).toBe('incomplete');
  });

  it('gates login too, without counting captcha failures as login failures', async () => {
    const env = fakeEnv({ ...ALWAYS_PASS });
    await setupSite(env);
    mockSiteverify(false, 'login');
    for (let i = 0; i < 6; i++) {
      const blocked = await call(
        env,
        '/auth/login',
        post({
          email: 'owner@example.com',
          password: 'a-long-enough-password',
          turnstile_token: 'bad-token',
        }),
      );
      expect(blocked.status).toBe(403);
      expect(blocked.json.error.code).toBe('captcha_failed');
    }
    // The 6 captcha failures did not lock the account.
    mockSiteverify(true, 'login');
    const good = await call(
      env,
      '/auth/login',
      post({
        email: 'owner@example.com',
        password: 'a-long-enough-password',
        turnstile_token: 'good-token',
      }),
    );
    expect(good.status).toBe(200);
  });

  it('unconfigured forms still work, protected by honeypot and rate limit', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const fetchMock = vi.fn(async () => {
      throw new Error('must not be called');
    });
    vi.stubGlobal('fetch', fetchMock);
    expect((await call(env, '/contact', post(VALID_MESSAGE))).status).toBe(201);
    const honeypot = await call(
      env,
      '/contact',
      post({ ...VALID_MESSAGE, website: 'spam' }),
    );
    expect(honeypot.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
