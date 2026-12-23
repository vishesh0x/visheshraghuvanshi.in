/**
 * Site settings store all editable public site text.
 * The database stores the settings as key and value rows.
 * Edit the settings in the dashboard.
 * The GET /api/settings route serves the settings.
 * Pages do not contain fixed personal text.
 */
import { DEFAULT_PRIVACY_TEXT, DEFAULT_TERMS_TEXT } from './legal';
import { nowIso } from './schema';
import type { LogoPreset, SiteSettings, SocialLink } from './types';
import { LOGO_PRESETS } from './logo';
import { isSafeSocialUrl } from './socials';
import type { SettingsInput } from './validation';

/** The site uses these settings before setup. The site also uses the settings after sample data removal. */
export const DEFAULT_SETTINGS: SiteSettings = {
  site_title: 'Personal notes',
  display_name: 'Your Name',
  location: '',
  time_zone: '',
  hero_suffix: '',
  tagline: 'Notes about my life and work.',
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
    'Write to me with this form.',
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
  share_image_key: '',
  logo_text: '',
  aside_home: 'Notes about each day.',
  aside_now: 'The current work.',
  aside_life: 'Goals with dates.',
  aside_books: 'Books and notes.',
  aside_sketch: 'Drawings with dates.',
  aside_milestones: 'Important dates and events.',
  aside_stats: 'Counts and dates.',
  aside_contact: 'Send a message.',
  now_updated_at: '',
  demo_mode: false,
};

/**
 * The first setup adds these sample settings.
 * The sample text is for a fictional person.
 * Replace the sample text in the dashboard.
 * The database marks the sample rows with is_demo.
 * The clear-demo route removes the sample rows.
 */
export const DEMO_SETTINGS: SiteSettings = {
  site_title: 'Sample Person notes',
  display_name: 'Sample Person',
  location: 'Sample City',
  time_zone: 'UTC',
  hero_suffix: '',
  tagline: 'Sample notes about life and work.',
  bio: 'This is sample content. Open the dashboard. Replace the sample text with your text.',
  footer_text: 'Sample footer text. Edit the text in the dashboard.',
  birthdate: '',
  now_reading: 'Sample book title',
  now_drawing: 'Sample drawing subject',
  now_learning: 'Sample learning topic',
  now_obsession: 'Sample interest topic',
  // These social links are sample links for a fictional person.
  // Replace the links in Settings.
  // An empty row does not show on the site.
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
    'This is sample contact text. Edit the text in Settings. ' +
    'Send a test message after the edit.',
  contact_form_enabled: true,
  privacy_text: DEFAULT_PRIVACY_TEXT,
  terms_text: DEFAULT_TERMS_TEXT,
  avatar_image_key: '',
  avatar_image_alt: '',
  hero_image_key: '',
  hero_image_alt: 'Sample image description for the home page.',
  now_image_key: 'demo/now-desk.svg',
  now_image_alt: 'Sample image description for the Now page.',
  logo_preset: 'initial-square',
  logo_image_key: '',
  share_image_key: '',
  logo_text: '',
  aside_home: 'Sample daily notes.',
  aside_now: 'Sample current work.',
  aside_life: 'Sample goals.',
  aside_books: 'Sample books.',
  aside_sketch: 'Sample drawings.',
  aside_milestones: 'Sample events.',
  aside_stats: 'Sample counts.',
  aside_contact: 'Sample messages.',
  now_updated_at: '',
  demo_mode: true,
};

const TEXT_KEYS = [
  'site_title',
  'display_name',
  'location',
  'time_zone',
  'hero_suffix',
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
  'share_image_key',
  'logo_text',
  'aside_home',
  'aside_now',
  'aside_life',
  'aside_books',
  'aside_sketch',
  'aside_milestones',
  'aside_stats',
  'aside_contact',
  'now_updated_at',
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
  settings.privacy_text = removeOldStarterNotes(settings.privacy_text);
  settings.terms_text = removeOldStarterNotes(settings.terms_text);
  return settings;
}

/** Visitors get only the year and the month of the birthdate. The full date stays in the dashboard. */
export function publicSettings(settings: SiteSettings): SiteSettings {
  return { ...settings, birthdate: settings.birthdate.slice(0, 7) };
}

/**
 * Older sites saved the starter legal text with notes for the owner, for
 * example "The owner must review the text". Visitors must not see these
 * notes. The function removes these exact old sentences. Other text stays.
 */
const OLD_STARTER_NOTES = [
  ' This starter text is editable in the dashboard. The text is not legal advice. The owner must review the text for the correct local rules.',
  'These starter terms are for a personal journal site. The owner can edit the terms in the dashboard. The terms are not legal advice. The owner must review the terms. The owner must add text that local law requires. Example: the governing law.',
];
export function removeOldStarterNotes(text: string): string {
  let out = text;
  for (const note of OLD_STARTER_NOTES) out = out.replace(note, '');
  return out.replace(/^\s+/, '');
}

function parseSocialLinks(value: string): SocialLink[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    // The read path uses the same scheme allowlist as writes.
    return parsed.filter(
      (entry): entry is SocialLink =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as SocialLink).label === 'string' &&
        typeof (entry as SocialLink).url === 'string' &&
        isSafeSocialUrl((entry as SocialLink).url),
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

/** Write all settings. Setup and sample data removal use this function. */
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
 * Save a partial dashboard edit.
 * A manual edit makes the value a user value.
 * The clear-demo route does not delete user values.
 */
export async function updateSettings(
  db: D1Database,
  input: SettingsInput,
): Promise<SiteSettings> {
  // A change to a Now entry sets the date that the Now page shows.
  const nowKeys = ['now_reading', 'now_drawing', 'now_learning', 'now_obsession'];
  if (Object.keys(input).some((key) => nowKeys.includes(key))) {
    const current = await getSettings(db);
    const changed = nowKeys.some(
      (key) => key in input && (input as Record<string, unknown>)[key] !== (current as unknown as Record<string, unknown>)[key],
    );
    if (changed) await upsertSetting(db, 'now_updated_at', new Date().toISOString().slice(0, 10), false);
  }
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
