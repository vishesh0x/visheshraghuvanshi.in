import { describe, expect, it, vi } from 'vitest';
vi.mock('cloudflare:workers', () => ({ env: {} }));
import { publicSettings } from '../src/lib/settings';
import { lifeInWeeks } from '../src/lib/site';
import { DEFAULT_SETTINGS } from '../src/lib/settings';
import { app } from '../src/server/app';
import { fakeEnv } from './helpers';

describe('public birthdate', () => {
  it('keeps the day out of the public routes', async () => {
    const env = fakeEnv();
    await app.request('https://example.com/settings', {}, env);
    await env.DB.prepare('INSERT INTO settings (key, value, is_demo, updated_at) VALUES (?, ?, ?, ?)')
      .bind('birthdate', '1995-04-23', 0, '2026-01-01T00:00:00Z')
      .run();
    for (const path of ['/settings', '/home']) {
      const text = await (await app.request(`https://example.com${path}`, {}, env)).text();
      expect(text).toContain('"birthdate":"1995-04"');
      expect(text).not.toContain('1995-04-23');
    }
  });

  it('counts the same weeks for each day of a month', () => {
    expect(lifeInWeeks('1995-04')).toEqual(lifeInWeeks('1995-04-23'));
    expect(lifeInWeeks('1995-04')).not.toBeNull();
    expect(lifeInWeeks('')).toBeNull();
    expect(publicSettings(DEFAULT_SETTINGS).birthdate).toBe('');
  });
});
