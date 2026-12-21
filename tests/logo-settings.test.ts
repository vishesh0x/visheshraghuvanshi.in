import { describe, expect, it } from 'vitest';
import {
  logoFaviconHref,
  logoMarkText,
  logoOgImage,
  logoSvg,
  logoWordmarkText,
} from '../src/lib/logo';
import { ensureSchema } from '../src/lib/schema';
import {
  DEFAULT_SETTINGS,
  DEMO_SETTINGS,
  getSettings,
  updateSettings,
  writeSettings,
} from '../src/lib/settings';
import { validateSettings } from '../src/lib/validation';
import { fakeD1 } from './helpers';

describe('logo and aside defaults', () => {
  it('defaults to a generic initial square with generic asides', () => {
    expect(DEFAULT_SETTINGS.logo_preset).toBe('initial-square');
    expect(DEFAULT_SETTINGS.logo_image_key).toBe('');
    expect(DEFAULT_SETTINGS.logo_text).toBe('');
    const asideKeys = [
      'aside_home',
      'aside_now',
      'aside_life',
      'aside_books',
      'aside_sketch',
      'aside_milestones',
      'aside_stats',
      'aside_contact',
    ] as const;
    for (const key of asideKeys) {
      expect(DEFAULT_SETTINGS[key].trim().length).toBeGreaterThan(0);
      expect(DEFAULT_SETTINGS[key]).not.toContain('@');
      expect(DEMO_SETTINGS[key].trim().length).toBeGreaterThan(0);
      expect(DEMO_SETTINGS[key]).not.toContain('@');
    }
    // The demo seed uses the same generic logo default.
    expect(DEMO_SETTINGS.logo_preset).toBe('initial-square');
  });

  it('derives the mark from the display name or custom text', () => {
    expect(logoMarkText(DEFAULT_SETTINGS)).toBe('Y');
    expect(
      logoMarkText({ ...DEFAULT_SETTINGS, display_name: 'Example Person' }),
    ).toBe('E');
    expect(
      logoMarkText({ ...DEFAULT_SETTINGS, logo_text: 'ex' }),
    ).toBe('ex');
    expect(
      logoWordmarkText({ ...DEFAULT_SETTINGS, display_name: 'Example Person' }),
    ).toBe('Example Person');
    expect(
      logoWordmarkText({ ...DEFAULT_SETTINGS, logo_text: 'example.' }),
    ).toBe('example.');
  });

  it('builds a favicon and og fallback per logo choice', () => {
    expect(logoFaviconHref(DEFAULT_SETTINGS)).toContain('data:image/svg+xml,');
    expect(logoSvg({ ...DEFAULT_SETTINGS, logo_preset: 'initial-circle' }))
      .toContain('<circle');
    expect(logoSvg({ ...DEFAULT_SETTINGS, logo_preset: 'asterisk' }))
      .toContain('#007439');
    const uploaded = {
      ...DEFAULT_SETTINGS,
      logo_preset: 'upload' as const,
      logo_image_key: 'site/2026/12/logo.png',
    };
    expect(logoFaviconHref(uploaded)).toBe('/media/site/2026/12/logo.png');
    expect(logoOgImage(uploaded)).toBe('/media/site/2026/12/logo.png');
    expect(logoOgImage(DEFAULT_SETTINGS)).toBe('/og.svg');
    // The upload preset uses the generated mark without an image.
    expect(
      logoFaviconHref({ ...DEFAULT_SETTINGS, logo_preset: 'upload' }),
    ).toContain('data:image/svg+xml,');
  });
});

describe('logo and aside validation', () => {
  it('accepts every preset, custom text and asides', () => {
    for (const preset of [
      'initial-square',
      'initial-circle',
      'asterisk',
      'wordmark',
      'upload',
    ]) {
      expect(validateSettings({ logo_preset: preset }).ok).toBe(true);
    }
    const result = validateSettings({
      logo_preset: 'upload',
      logo_image_key: 'site/2026/12/logo.svg',
      logo_text: 'E',
      aside_home: 'my own aside',
      aside_stats: '',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.logo_preset).toBe('upload');
      expect(result.data.aside_home).toBe('my own aside');
      expect(result.data.aside_stats).toBe('');
    }
  });

  it('rejects unknown presets, bad image keys and overlong text', () => {
    expect(validateSettings({ logo_preset: 'tick' }).ok).toBe(false);
    expect(
      validateSettings({ logo_image_key: '../secret.png' }).ok,
    ).toBe(false);
    expect(
      validateSettings({ logo_text: 'x'.repeat(25) }).ok,
    ).toBe(false);
    expect(
      validateSettings({ aside_now: 'x'.repeat(121) }).ok,
    ).toBe(false);
  });
});

describe('logo and aside persistence', () => {
  it('round-trips through writeSettings and getSettings', async () => {
    const db = fakeD1();
    await ensureSchema(db);
    await writeSettings(
      db,
      {
        ...DEFAULT_SETTINGS,
        display_name: 'Example Person',
        logo_preset: 'asterisk',
        logo_text: 'E',
        aside_life: 'one day, dated',
      },
      false,
    );
    const settings = await getSettings(db);
    expect(settings.logo_preset).toBe('asterisk');
    expect(settings.logo_text).toBe('E');
    expect(settings.aside_life).toBe('one day, dated');
    expect(settings.aside_now).toBe(DEFAULT_SETTINGS.aside_now);
  });

  it('round-trips a partial dashboard update', async () => {
    const db = fakeD1();
    await ensureSchema(db);
    await writeSettings(db, DEMO_SETTINGS, true);
    const updated = await updateSettings(db, {
      logo_preset: 'upload',
      logo_image_key: 'site/2026/12/mark.png',
      aside_contact: 'write kindly',
    });
    expect(updated.logo_preset).toBe('upload');
    expect(updated.logo_image_key).toBe('site/2026/12/mark.png');
    expect(updated.aside_contact).toBe('write kindly');
    const reread = await getSettings(db);
    expect(reread.logo_preset).toBe('upload');
    expect(reread.aside_contact).toBe('write kindly');
  });

  it('ignores a corrupt stored preset and keeps the default', async () => {
    const db = fakeD1();
    await ensureSchema(db);
    await writeSettings(db, DEFAULT_SETTINGS, false);
    await db
      .prepare(`UPDATE settings SET value = 'tick' WHERE key = 'logo_preset'`)
      .run();
    const settings = await getSettings(db);
    expect(settings.logo_preset).toBe('initial-square');
  });
});
