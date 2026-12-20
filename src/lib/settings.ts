/**
 * Site settings: every word on the public site that a forker might
 * want to change. Stored as key/value rows, edited from the
 * dashboard, served to the frontend through GET /api/settings.
 * Nothing here is hardcoded into pages.
 */
import { DEFAULT_PRIVACY_TEXT, DEFAULT_TERMS_TEXT } from './legal';
import { nowIso } from './schema';
import type { LogoPreset, SiteSettings, SocialLink } from './types';
import { LOGO_PRESETS } from './logo';
import type { SettingsInput } from './validation';

/** Used before setup and after demo data is cleared. */
export const DEFAULT_SETTINGS: SiteSettings = {
  site_title: 'My corner of the internet',
  display_name: 'Your Name',
  tagline: "I don't know what's going on either.",
  bio: '',
  footer_text: '',
  birthdate: '',
  now_reading: '',
  now_drawing: '',
  now_learning: '',
  now_obsession: '',
  social_links: [],
  contact_email: '',
  contact_intro:
    'Questions, corrections, book recommendations, or a kind word about a drawing. ' +
    'Write below and it lands in my dashboard inbox. I read everything, even when a reply takes a while.',
  contact_form_enabled: true,
  privacy_text: DEFAULT_PRIVACY_TEXT,
  terms_text: DEFAULT_TERMS_TEXT,
  avatar_image_key: '',
  avatar_image_alt: '',
  hero_image_key: '',
  hero_image_alt: '',
  now_image_key: '',
  now_image_alt: '',
  logo_preset: 'initial-square',
  logo_image_key: '',
  logo_text: '',
  aside_home: 'the boring parts are the point',
  aside_now: 'no streaks, no guilt',
  aside_life: 'someday is not a date',
  aside_books: 'rated in dots, not stars',
  aside_sketch: 'dated, unedited',
  aside_milestones: 'the person, not the CV',
  aside_stats: 'the honest fractions',
  aside_contact: 'a human reads these, eventually',
  demo_mode: false,
};

/**
 * Demo settings seeded at first-run setup. Clearly sample content for
 * a fictional person, so the site looks alive before the owner
 * replaces it from the dashboard. Marked is_demo in the database and
 * removed by the clear-demo endpoint.
 */
export const DEMO_SETTINGS: SiteSettings = {
  site_title: 'Sample Person, somewhere on the internet',
  display_name: 'Sample Person',
  tagline: "I don't know what's going on either.",
  bio: 'This is demo content. Log in to the dashboard and replace every word of it with your own story. Nothing on this page is real yet.',
  footer_text: 'Demo footer. Edit me in the dashboard.',
  birthdate: '',
  now_reading: 'A sample book about paying attention',
  now_drawing: 'Hands. Always hands. (Sample entry.)',
  now_learning: 'How to keep a plant alive for a whole year',
  now_obsession: 'Old maps of places that no longer exist',
  // Clearly sample socials for a fictional person. Replace them in
  // Settings; empty rows are hidden on the site.
  social_links: [
    { label: 'Sample Instagram', url: 'https://instagram.com/', kind: 'instagram' },
    { label: 'Sample GitHub', url: 'https://github.com/', kind: 'github' },
    { label: 'Sample X', url: 'https://x.com/', kind: 'x' },
    { label: 'Sample LinkedIn', url: 'https://linkedin.com/', kind: 'linkedin' },
    { label: 'Sample YouTube', url: 'https://youtube.com/', kind: 'youtube' },
    { label: 'Sample email', url: 'mailto:hello@example.com', kind: 'email' },
    { label: 'Sample website', url: 'https://example.com/', kind: 'website' },
  ],
  contact_email: 'hello@example.com',
  contact_intro:
    'Sample contact intro. Replace this in Settings with your own words, ' +
    'then send yourself a test message to see the dashboard inbox work.',
  contact_form_enabled: true,
  privacy_text: DEFAULT_PRIVACY_TEXT,
  terms_text: DEFAULT_TERMS_TEXT,
  avatar_image_key: '',
  avatar_image_alt: '',
  hero_image_key: '',
  hero_image_alt: 'Sample line drawing of a desk by a window',
  now_image_key: 'demo/now-desk.svg',
  now_image_alt: 'Sample line drawing of a desk with a notebook and a cup',
  logo_preset: 'initial-square',
  logo_image_key: '',
  logo_text: '',
  aside_home: 'the boring parts are the point',
  aside_now: 'no streaks, no guilt',
  aside_life: 'someday is not a date',
  aside_books: 'rated in dots, not stars',
  aside_sketch: 'dated, unedited',
  aside_milestones: 'the person, not the CV',
  aside_stats: 'the honest fractions',
  aside_contact: 'a human reads these, eventually',
  demo_mode: true,
};

const TEXT_KEYS = [
  'site_title',
  'display_name',
  'tagline',
  'bio',
  'footer_text',
  'birthdate',
  'now_reading',
  'now_drawing',
  'now_learning',
  'now_obsession',
  'contact_email',
  'contact_intro',
  'privacy_text',
  'terms_text',
  'avatar_image_key',
  'avatar_image_alt',
  'hero_image_key',
  'hero_image_alt',
  'now_image_key',
  'now_image_alt',
  'logo_preset',
  'logo_image_key',
  'logo_text',
  'aside_home',
  'aside_now',
  'aside_life',
  'aside_books',
  'aside_sketch',
  'aside_milestones',
  'aside_stats',
  'aside_contact',
] as const;

interface SettingRow {
  key: string;
  value: string;
  is_demo: number;
}

export async function getSettings(db: D1Database): Promise<SiteSettings> {
  const { results } = await db
    .prepare(`SELECT key, value, is_demo FROM settings`)
    .all<SettingRow>();
  const settings: SiteSettings = { ...DEFAULT_SETTINGS, social_links: [] };
  let demoMode = false;
  for (const row of results) {
    if (row.key === 'demo_mode') {
      demoMode = row.value === '1';
    } else if (row.key === 'contact_form_enabled') {
      settings.contact_form_enabled = row.value === '1';
    } else if (row.key === 'social_links') {
      settings.social_links = parseSocialLinks(row.value);
    } else if (row.key === 'logo_preset') {
      if ((LOGO_PRESETS as readonly string[]).includes(row.value)) {
        settings.logo_preset = row.value as LogoPreset;
      }
    } else if ((TEXT_KEYS as readonly string[]).includes(row.key)) {
      (settings as unknown as Record<string, string>)[row.key] = row.value;
    }
  }
  settings.demo_mode = demoMode;
  return settings;
}

function parseSocialLinks(value: string): SocialLink[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SocialLink =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as SocialLink).label === 'string' &&
        typeof (entry as SocialLink).url === 'string',
    );
  } catch {
    return [];
  }
}

async function upsertSetting(
  db: D1Database,
  key: string,
  value: string,
  isDemo: boolean,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO settings (key, value, is_demo, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value,
         is_demo = excluded.is_demo, updated_at = excluded.updated_at`,
    )
    .bind(key, value, isDemo ? 1 : 0, nowIso())
    .run();
}

/** Write a full settings object. Used by seeding and demo clearing. */
export async function writeSettings(
  db: D1Database,
  settings: SiteSettings,
  isDemo: boolean,
): Promise<void> {
  for (const key of TEXT_KEYS) {
    await upsertSetting(db, key, settings[key], isDemo);
  }
  await upsertSetting(db, 'social_links', JSON.stringify(settings.social_links), isDemo);
  await upsertSetting(
    db,
    'contact_form_enabled',
    settings.contact_form_enabled ? '1' : '0',
    isDemo,
  );
  await upsertSetting(db, 'demo_mode', settings.demo_mode ? '1' : '0', isDemo);
}

/**
 * Apply a partial dashboard edit. Editing any setting by hand takes
 * the site out of demo mode for settings purposes: the value is now
 * the owner's, so clear-demo will not wipe it.
 */
export async function updateSettings(
  db: D1Database,
  input: SettingsInput,
): Promise<SiteSettings> {
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    const stored =
      key === 'social_links'
        ? JSON.stringify(value)
        : typeof value === 'boolean'
          ? value
            ? '1'
            : '0'
          : String(value);
    await upsertSetting(db, key, stored, false);
  }
  return getSettings(db);
}
