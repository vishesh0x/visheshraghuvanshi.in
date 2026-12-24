import { describe, expect, it } from 'vitest';
import { app } from '../src/server/app';
import { fakeEnv } from './helpers';
import { clearDemo, seedDemo } from '../src/lib/seed';
import type { AppEnv } from '../src/lib/types';

const ORIGIN = 'https://example.com';

/**
 * D1 limits the terms in 1 compound SELECT.
 * A UNION of 6 selects fails on D1.
 * The error text is: too many terms in compound SELECT.
 * The fake database uses node:sqlite.
 * Node sqlite accepts the UNION.
 * This wrapper adds the D1 limit to the fake.
 * The test then fails on the old code.
 */
function withD1CompoundLimit(env: AppEnv): AppEnv {
  const db = env.DB as unknown as {
    prepare: (sql: string) => unknown;
    batch: unknown;
    exec: unknown;
  };
  const limited = {
    ...db,
    prepare: (sql: string) => {
      const terms = sql.split(/\bUNION\b/i).length;
      if (terms > 5) {
        throw new Error('D1_ERROR: too many terms in compound SELECT: SQLITE_ERROR');
      }
      return db.prepare(sql);
    },
  };
  return { ...env, DB: limited as unknown as D1Database };
}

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

describe('demo data removal on D1 limits', () => {
  it('runs setup, seeds demo data, and clears demo data', async () => {
    const env = withD1CompoundLimit(fakeEnv());

    const setup = await call(
      env,
      '/auth/setup',
      post({
        setupToken: 'test-setup-token-with-32-characters-or-more',
        email: 'owner@example.com',
        password: 'a-long-enough-password',
      }),
    );
    expect(setup.status).toBe(201);
    expect(setup.json.seeded_demo).toBe(true);
    expect(setup.json.demo_counts.life_items).toBeGreaterThan(0);
    const cookie = setup.cookie ?? undefined;

    const cleared = await call(
      env,
      '/admin/demo/clear',
      post({ confirm: 'CLEAR DEMO' }, cookie),
    );
    expect(cleared.status).toBe(200);
    expect(cleared.json.ok).toBe(true);
    expect(cleared.json.demo.life_items).toBe(0);
    expect(cleared.json.demo.books).toBe(0);
    expect(cleared.json.demo.drawings).toBe(0);
    expect(cleared.json.demo.milestones).toBe(0);
    expect(cleared.json.demo.contact_messages).toBe(0);
    expect(cleared.json.settings.demo_mode).toBe(false);
  });

  it('keeps the image of a sample entry that the owner edited', async () => {
    const env = fakeEnv();
    const setup = await call(
      env,
      '/auth/setup',
      post({
        setupToken: 'test-setup-token-with-32-characters-or-more',
        email: 'owner@example.com',
        password: 'a-long-enough-password',
      }),
    );
    expect(setup.json.seeded_demo).toBe(true);
    const { results } = await env.DB.prepare(
      `SELECT id, image_key FROM drawings WHERE image_key IS NOT NULL ORDER BY id`,
    ).all<{ id: string; image_key: string }>();
    const [kept, removed] = results;
    await env.DB.prepare(`UPDATE drawings SET is_demo = 0 WHERE id = ?`).bind(kept.id).run();

    // The new sample entries use the same image files as the edited entry.
    await clearDemo(env.DB, env.MEDIA);
    await seedDemo(env.DB, env.MEDIA, { settings: false });
    await clearDemo(env.DB, env.MEDIA);

    expect(await env.MEDIA!.get(kept.image_key)).not.toBeNull();
    expect(await env.MEDIA!.get(removed.image_key)).toBeNull();
  });
});
