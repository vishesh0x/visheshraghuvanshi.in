import { describe, expect, it } from 'vitest';
import { app } from '../src/server/app';
import { slugify, validateNote } from '../src/lib/validation';
import { fakeEnv } from './helpers';
import type { AppEnv } from '../src/lib/types';

const ORIGIN = 'https://example.com';

async function call(env: AppEnv, path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('origin', ORIGIN);
  if (init.body && typeof init.body === 'string') headers.set('content-type', 'application/json');
  const response = await app.request(`${ORIGIN}${path}`, { ...init, headers }, env);
  const setCookie = response.headers.get('set-cookie');
  return {
    status: response.status,
    json: (await response.json().catch(() => null)) as any,
    cookie: setCookie ? setCookie.split(';')[0] : null,
  };
}

const send = (method: string, body: unknown, cookie: string): RequestInit => ({
  method,
  body: JSON.stringify(body),
  headers: { cookie },
});

async function owner(env: AppEnv): Promise<string> {
  const result = await call(env, '/auth/setup', {
    method: 'POST',
    body: JSON.stringify({
      setupToken: 'test-setup-token-with-32-characters-or-more',
      email: 'owner@example.com',
      password: 'a-long-enough-password',
    }),
  });
  expect(result.status).toBe(201);
  return result.cookie!;
}

describe('note validation', () => {
  it('makes an address part from a title', () => {
    expect(slugify('My first note!')).toBe('my-first-note');
    expect(slugify('  Café — notes  ')).toBe('cafe-notes');
    expect(validateNote({ title: 'Hello world' }, false)).toMatchObject({ ok: true, data: { slug: 'hello-world', status: 'draft' } });
    expect(validateNote({ title: 'A', status: 'live' }, false).ok).toBe(false);
  });
});

describe('notes API', () => {
  it('keeps drafts private and publishes with a date and a unique address', async () => {
    const env = fakeEnv();
    const cookie = await owner(env);

    const draft = await call(env, '/admin/notes', send('POST', { title: 'First note', body: 'Hello.' }, cookie));
    expect(draft.status).toBe(201);
    expect(draft.json.item).toMatchObject({ slug: 'first-note', status: 'draft', published_at: null });

    expect((await call(env, '/notes')).json.items).toEqual([]);
    expect((await call(env, '/notes/first-note')).status).toBe(404);
    expect((await call(env, '/admin/notes', { headers: { cookie } })).json.items).toHaveLength(1);
    expect((await call(env, '/admin/notes')).status).toBe(401);

    const published = await call(env, `/admin/notes/${draft.json.item.id}`, send('PATCH', { status: 'published' }, cookie));
    expect(published.status).toBe(200);
    expect(published.json.item.published_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const second = await call(env, '/admin/notes', send('POST', { title: 'First note', status: 'published', published_at: '2026-01-02' }, cookie));
    expect(second.json.item.slug).toBe('first-note-2');

    const list = await call(env, '/notes');
    expect(list.json.items.map((note: any) => note.slug)).toEqual(['first-note', 'first-note-2']);
    expect((await call(env, '/notes/first-note')).json.item.title).toBe('First note');

    const stats = await call(env, '/stats');
    expect(stats.json.stats.notes_count).toBe(2);
    const home = await call(env, '/home');
    expect(home.json.notes).toHaveLength(2);
  });
});
