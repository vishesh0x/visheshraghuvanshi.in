import { describe, expect, it } from 'vitest';
import { app } from '../src/server/app';
import { fakeEnv } from './helpers';
import type { AppEnv } from '../src/lib/types';

const ORIGIN = 'https://example.com';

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
  const response = await app.request(
    `${ORIGIN}${path}`,
    { ...init, headers },
    env,
  );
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
  expect(result.cookie).toContain('session=');
  return result;
}

describe('first-run setup and demo seed', () => {
  it('rejects a wrong setup token and short passwords', async () => {
    const env = fakeEnv();
    const wrong = await call(
      env,
      '/auth/setup',
      post({ setupToken: 'nope', email: 'o@example.com', password: 'long-enough-1' }),
    );
    expect(wrong.status).toBe(403);
    const short = await call(
      env,
      '/auth/setup',
      post({ setupToken: 'test-setup-token-with-32-characters-or-more', email: 'o@example.com', password: 'short' }),
    );
    expect(short.status).toBe(400);
  });

  it('creates the admin, seeds labelled demo content and closes setup', async () => {
    const env = fakeEnv();
    const setup = await setupSite(env);
    expect(setup.json.seeded_demo).toBe(true);
    expect(setup.json.demo_counts.life_items).toBeGreaterThan(0);
    expect(setup.json.next_steps.length).toBeGreaterThan(0);

    const again = await call(
      env,
      '/auth/setup',
      post({
        setupToken: 'test-setup-token-with-32-characters-or-more',
        email: 'other@example.com',
        password: 'another-long-password',
      }),
    );
    expect(again.status).toBe(409);

    const home = await call(env, '/home');
    expect(home.json.settings.demo_mode).toBe(true);
    expect(home.json.settings.display_name).toContain('Sample');
    expect(home.json.stats.dreams_total).toBeGreaterThan(0);
    expect(home.json.stats.dreams_done).toBe(1);
    expect(home.json.stats.books_finished_this_year).toBeGreaterThan(0);
    expect(home.json.stats.drawings_count).toBe(3);
    expect(home.json.life_items[0].title).toContain('Sample dream');
    expect(home.json.drawings[0].image_url).toMatch(/^\/media\/demo\//);

    const horizons = new Set(home.json.life_items.map((item: any) => item.horizon));
    expect(horizons).toEqual(new Set(['this_year', 'next_years', 'lifetime']));
  });
});

describe('auth', () => {
  it('logs in, reads the session, logs out', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const bad = await call(
      env,
      '/auth/login',
      post({ email: 'owner@example.com', password: 'wrong-password-1' }),
    );
    expect(bad.status).toBe(401);

    const good = await call(
      env,
      '/auth/login',
      post({ email: 'owner@example.com', password: 'a-long-enough-password' }),
    );
    expect(good.status).toBe(200);
    const me = await call(env, '/auth/me', { headers: { cookie: good.cookie! } });
    expect(me.json.admin.email).toBe('owner@example.com');

    await call(env, '/auth/logout', post({}, good.cookie!));
    const after = await call(env, '/auth/me', { headers: { cookie: good.cookie! } });
    expect(after.status).toBe(401);
  });

  it('rate limits repeated failed logins', async () => {
    const env = fakeEnv();
    await setupSite(env);
    let lastStatus = 0;
    for (let i = 0; i < 6; i++) {
      const result = await call(
        env,
        '/auth/login',
        post({ email: 'owner@example.com', password: 'wrong-password-1' }),
      );
      lastStatus = result.status;
    }
    expect(lastStatus).toBe(429);
  });

  it('has no email reset endpoints; recovery is TOTP based', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const forgot = await call(
      env,
      '/auth/forgot-password',
      post({ email: 'owner@example.com' }),
    );
    expect(forgot.status).toBe(404);
    const reset = await call(
      env,
      '/auth/reset-password',
      post({ token: 'anything', password: 'brand-new-password' }),
    );
    expect(reset.status).toBe(404);
  });
});

describe('admin CRUD, settings and demo controls', () => {
  it('requires auth for admin endpoints', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const result = await call(env, '/admin/overview');
    expect(result.status).toBe(401);
  });

  it('edits settings, creates and deletes content, clears only demo data', async () => {
    const env = fakeEnv();
    const setup = await setupSite(env);
    const cookie = setup.cookie!;

    const settings = await call(env, '/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        display_name: 'Real Person',
        tagline: 'My own words.',
        social_links: [{ label: 'GitHub', url: 'https://github.com/real' }],
      }),
      headers: { cookie },
    });
    expect(settings.json.settings.display_name).toBe('Real Person');

    const created = await call(
      env,
      '/admin/life-items',
      post(
        { title: 'My real dream', horizon: 'lifetime', ladder: ['First step'] },
        cookie,
      ),
    );
    expect(created.status).toBe(201);
    expect(created.json.item.is_demo).toBe(false);
    const id = created.json.item.id;

    const patched = await call(env, `/admin/life-items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'in_progress', next_rung: 'Start' }),
      headers: { cookie },
    });
    expect(patched.json.item.status).toBe('in_progress');
    expect(patched.json.item.title).toBe('My real dream');

    const noConfirm = await call(env, '/admin/demo/clear', post({}, cookie));
    expect(noConfirm.status).toBe(400);

    const cleared = await call(
      env,
      '/admin/demo/clear',
      post({ confirm: 'CLEAR DEMO' }, cookie),
    );
    expect(cleared.status).toBe(200);
    expect(cleared.json.demo.life_items).toBe(0);
    expect(cleared.json.settings.demo_mode).toBe(false);
    // Owner edits survive the clear.
    expect(cleared.json.settings.display_name).toBe('Real Person');
    expect(cleared.json.settings.tagline).toBe('My own words.');

    const life = await call(env, '/life-items');
    expect(life.json.items).toHaveLength(1);
    expect(life.json.items[0].title).toBe('My real dream');
    const books = await call(env, '/books');
    expect(books.json.items).toHaveLength(0);

    const reseeded = await call(env, '/admin/demo/reseed', post({}, cookie));
    expect(reseeded.json.seeded).toBe(true);
    expect(reseeded.json.demo.books).toBeGreaterThan(0);
    // Reseed does not overwrite owner settings outside demo mode.
    expect(reseeded.json.settings.display_name).toBe('Real Person');

    const deleted = await call(env, `/admin/life-items/${id}`, {
      method: 'DELETE',
      headers: { cookie },
    });
    expect(deleted.status).toBe(200);
  });

  it('uploads images to R2 and rejects non-images', async () => {
    const env = fakeEnv();
    const setup = await setupSite(env);
    const cookie = setup.cookie!;

    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const form = new FormData();
    form.set('file', new File([png], 'sketch.png', { type: 'image/png' }));
    form.set('folder', 'drawings');
    const upload = await call(env, '/admin/upload', {
      method: 'POST',
      body: form,
      headers: { cookie },
    });
    expect(upload.status).toBe(201);
    expect(upload.json.key).toMatch(/^drawings\/\d{4}\/\d{2}\//);
    expect(upload.json.url).toBe(`/media/${upload.json.key}`);

    const fakeForm = new FormData();
    fakeForm.set(
      'file',
      new File(['hello'], 'fake.png', { type: 'image/png' }),
    );
    const rejected = await call(env, '/admin/upload', {
      method: 'POST',
      body: fakeForm,
      headers: { cookie },
    });
    expect(rejected.status).toBe(415);
  });
});

describe('detail endpoints and optional demo images', () => {
  it('serves single items and 404s for missing ids', async () => {
    const env = fakeEnv();
    await setupSite(env);
    const life = await call(env, '/life-items');
    const withCover = life.json.items.find(
      (item: any) => item.cover_image_key,
    );
    expect(withCover).toBeTruthy();
    expect(withCover.cover_image_alt).toContain('Sample');
    expect(withCover.plan_notes).toContain('Sample plan notes');

    const detail = await call(env, `/life-items/${withCover.id}`);
    expect(detail.status).toBe(200);
    expect(detail.json.item.id).toBe(withCover.id);
    expect(detail.json.item.cover_image_url).toBe(
      `/media/${withCover.cover_image_key}`,
    );

    const missing = await call(env, '/life-items/no-such-id');
    expect(missing.status).toBe(404);
    expect((await call(env, '/books/no-such-id')).status).toBe(404);
    expect((await call(env, '/milestones/no-such-id')).status).toBe(404);

    const milestones = await call(env, '/milestones');
    const withPhoto = milestones.json.items.find(
      (item: any) => item.image_key,
    );
    expect(withPhoto.image_alt).toContain('Sample');
    const milestoneDetail = await call(env, `/milestones/${withPhoto.id}`);
    expect(milestoneDetail.json.item.title).toBe(withPhoto.title);
  });

  it('clear-demo removes demo images from R2', async () => {
    const env = fakeEnv();
    const setup = await setupSite(env);
    const store = (env.MEDIA as any).store as Map<string, unknown>;
    expect(store.has('demo/life-run-cover.svg')).toBe(true);
    expect(store.has('demo/now-desk.svg')).toBe(true);
    const cleared = await call(
      env,
      '/admin/demo/clear',
      post({ confirm: 'CLEAR DEMO' }, setup.cookie!),
    );
    expect(cleared.status).toBe(200);
    expect(store.has('demo/life-run-cover.svg')).toBe(false);
    expect(store.has('demo/life-tree-proof.svg')).toBe(false);
    expect(store.has('demo/milestone-door.svg')).toBe(false);
    expect(store.has('demo/now-desk.svg')).toBe(false);
    expect(cleared.json.settings.now_image_key).toBe('');
  });
});
