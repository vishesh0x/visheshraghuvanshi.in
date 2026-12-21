import { describe, expect, it } from 'vitest';
import { app } from '../src/server/app';
import { fakeEnv } from './helpers';
import type { AppEnv } from '../src/lib/types';

const ORIGIN = 'https://example.com';
const PASSWORD = 'a-long-enough-password';
const SETUP_TOKEN = 'test-setup-token-with-32-characters-or-more';

async function call(env: AppEnv, path: string, init: RequestInit = {}, cookie = '') {
  const headers = new Headers(init.headers);
  headers.set('origin', ORIGIN);
  if (init.body) headers.set('content-type', 'application/json');
  if (cookie) headers.set('cookie', cookie);
  const response = await app.request(`${ORIGIN}${path}`, { ...init, headers }, env);
  const cookies: Record<string, string> = {};
  for (const header of response.headers.getSetCookie()) {
    const pair = header.split(';')[0];
    const eq = pair.indexOf('=');
    if (eq > 0) cookies[pair.slice(0, eq)] = pair.slice(eq + 1);
  }
  return { status: response.status, json: await response.json().catch(() => null), cookies };
}

async function setup(env: AppEnv): Promise<string> {
  const result = await call(env, '/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ setupToken: SETUP_TOKEN, email: 'owner@example.com', password: PASSWORD }),
  });
  expect(result.status).toBe(201);
  return `__Host-session=${result.cookies['__Host-session']}`;
}

function age(env: AppEnv, key: string, hours: number) {
  const store = (env.MEDIA as unknown as { store: Map<string, { uploaded: Date }> }).store;
  store.get(key)!.uploaded = new Date(Date.now() - hours * 60 * 60 * 1000);
}

describe('unused media clean-up', () => {
  it('lists only old files that no page uses', async () => {
    const env = fakeEnv();
    const session = await setup(env);
    await env.MEDIA.put('drawings/2026/01/old-unused.png', new Uint8Array(10));
    await env.MEDIA.put('drawings/2026/01/new-upload.png', new Uint8Array(10));
    age(env, 'drawings/2026/01/old-unused.png', 48);
    // A demo seed puts used files in storage too.
    const store = (env.MEDIA as unknown as { store: Map<string, unknown> }).store;
    for (const key of store.keys()) {
      if (key.startsWith('demo/')) age(env, key, 48);
    }
    const result = await call(env, '/admin/media/unused', {}, session);
    expect(result.status).toBe(200);
    const json = result.json as any;
    const keys = json.report.unused.map((file: { key: string }) => file.key);
    expect(keys).toContain('drawings/2026/01/old-unused.png');
    expect(keys).not.toContain('drawings/2026/01/new-upload.png');
    expect(json.report.recent_files).toBeGreaterThanOrEqual(1);
    for (const key of keys) {
      expect(key.startsWith('demo/now-desk')).toBe(false);
    }
  });

  it('deletes unused files and keeps used ones', async () => {
    const env = fakeEnv();
    const session = await setup(env);
    await env.MEDIA.put('misc/2026/01/unused.png', new Uint8Array(4));
    age(env, 'misc/2026/01/unused.png', 48);
    await env.DB.prepare(
      `INSERT INTO settings (key, value, is_demo, updated_at) VALUES ('hero_image_key', 'site/2026/01/hero.png', 0, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
      .bind(new Date().toISOString())
      .run();
    await env.MEDIA.put('site/2026/01/hero.png', new Uint8Array(4));
    age(env, 'site/2026/01/hero.png', 48);
    const result = await call(
      env,
      '/admin/media/delete-unused',
      {
        method: 'POST',
        body: JSON.stringify({
          confirm: 'DELETE UNUSED',
          keys: ['misc/2026/01/unused.png', 'site/2026/01/hero.png'],
        }),
      },
      session,
    );
    expect(result.status).toBe(200);
    const json = result.json as any;
    expect(json.deleted).toBe(1);
    expect(json.kept).toBe(1);
    expect(await env.MEDIA.head('misc/2026/01/unused.png')).toBeNull();
    expect(await env.MEDIA.head('site/2026/01/hero.png')).not.toBeNull();
  });

  it('needs the confirm word and a session', async () => {
    const env = fakeEnv();
    const session = await setup(env);
    const noConfirm = await call(
      env,
      '/admin/media/delete-unused',
      { method: 'POST', body: JSON.stringify({ keys: ['a.png'] }) },
      session,
    );
    expect(noConfirm.status).toBe(400);
    const noSession = await call(env, '/admin/media/unused');
    expect(noSession.status).toBe(401);
  });

  it('refuses a single delete of an image in use', async () => {
    const env = fakeEnv();
    const session = await setup(env);
    const result = await call(
      env,
      '/admin/media/delete',
      { method: 'POST', body: JSON.stringify({ key: 'demo/now-desk.svg' }) },
      session,
    );
    expect(result.status).toBe(409);
  });
});
