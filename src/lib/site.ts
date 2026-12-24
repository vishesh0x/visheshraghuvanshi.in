/**
 * Server helpers for the public pages and the dashboard.
 *
 * The server calls the Hono app in the same process. The call
 * includes the visitor cookie. Public pages, auth state, and the
 * API use the same data. Dashboard code in the browser uses the
 * same endpoints with HTTP. See src/scripts/api.ts.
 */
import { env } from 'cloudflare:workers';
import { app, type SiteStats } from '../server/app';
import { imageUrl } from './images';
import { DEFAULT_SETTINGS } from './settings';
import { socialEmail } from './socials';
import type { TurnstileStatus } from './turnstile';
import type {
  Book,
  Drawing,
  LifeItem,
  Milestone,
  Note,
  SiteSettings,
} from './types';

export type { SiteStats };

export interface AuthStatus {
  setup_required: boolean;
  authenticated: boolean;
  admin: { email: string } | null;
  /** The password is correct. The user must enter a TOTP code. */
  totp_pending: boolean;
}

export interface HomeData {
  settings: SiteSettings;
  stats: SiteStats;
  life_items: LifeItem[];
  books: Book[];
  drawings: Drawing[];
  milestones: Milestone[];
  /** The newest published notes. */
  notes: Note[];
}

const EMPTY_STATS: SiteStats = {
  books_finished_this_year: 0,
  books_finished_total: 0,
  books_reading: 0,
  books_total: 0,
  dreams_done: 0,
  dreams_total: 0,
  dreams_in_progress: 0,
  drawings_count: 0,
  milestones_count: 0,
  notes_count: 0,
  demo_mode: false,
};

/** Call the Hono API in the same process. Include the session cookie. */
export async function apiGet<T>(path: string, request: Request): Promise<T | null> {
  try {
    const url = new URL(path, request.url);
    const forwarded = new Request(url, {
      headers: { cookie: request.headers.get('cookie') ?? '' },
    });
    const response = await app.fetch(forwarded, env);
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function getAuthStatus(request: Request): Promise<AuthStatus> {
  return (
    (await apiGet<AuthStatus>('/auth/status', request)) ?? {
      setup_required: false,
      authenticated: false,
      admin: null,
      totp_pending: false,
    }
  );
}

export async function getHome(request: Request): Promise<HomeData> {
  const data = await apiGet<HomeData>('/home', request);
  return (
    data ?? {
      settings: { ...DEFAULT_SETTINGS },
      stats: { ...EMPTY_STATS },
      life_items: [],
      books: [],
      drawings: [],
      milestones: [],
      notes: [],
    }
  );
}

export async function getSettings(request: Request): Promise<SiteSettings> {
  const data = await apiGet<{ settings: SiteSettings }>('/settings', request);
  return data?.settings ?? { ...DEFAULT_SETTINGS };
}

export interface PublicConfig {
  settings: SiteSettings;
  turnstile: TurnstileStatus;
}

/** Get Settings and the public Turnstile configuration for form pages. */
export async function getPublicConfig(request: Request): Promise<PublicConfig> {
  const data = await apiGet<PublicConfig>('/settings', request);
  return (
    data ?? {
      settings: { ...DEFAULT_SETTINGS },
      turnstile: { state: 'off', enabled: false, site_key: null },
    }
  );
}

/**
 * Get the owner contact email for the contact and legal pages.
 * Use the Settings field first. Use an email social link second.
 */
export function ownerEmail(settings: SiteSettings): string {
  return settings.contact_email.trim() || socialEmail(settings.social_links);
}

export async function getList<T>(path: string, request: Request): Promise<T[]> {
  const data = await apiGet<{ items: T[] }>(path, request);
  return data?.items ?? [];
}

export async function getItem<T>(path: string, request: Request): Promise<T | null> {
  const data = await apiGet<{ item: T }>(path, request);
  return data?.item ?? null;
}

export async function getStats(request: Request): Promise<SiteStats> {
  const data = await apiGet<{ stats: SiteStats }>('/stats', request);
  return data?.stats ?? { ...EMPTY_STATS };
}

/** Get a resized image URL for a stored key. Use the original image if a transform is not available. */
export function img(
  key: string | null | undefined,
  width: number,
  request: Request,
): string | null {
  return imageUrl(
    key,
    { width },
    { origin: new URL(request.url).origin, transformsSetting: env.IMAGE_TRANSFORMS },
  );
}

/**
 * Get a responsive srcset for a stored key. The image helper
 * makes each URL. If transforms are off, each URL is the
 * original image.
 */
export function imgSrcset(
  key: string | null | undefined,
  widths: number[],
  request: Request,
): string | undefined {
  if (!key) return undefined;
  const parts = widths
    .map((width) => {
      const url = img(key, width, request);
      return url ? `${url} ${width}w` : null;
    })
    .filter(Boolean);
  return parts.length ? parts.join(', ') : undefined;
}

// ------------------------------------------------------------------
// Formatting shared by pages
// ------------------------------------------------------------------

/**
 * The site shows dates as day/month/year with 2-digit days and months,
 * for example 21/12/2026. Machine dates (datetime attributes, the sitemap
 * and structured data) stay in ISO format.
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return value;
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

/** The same format as formatDate. The 2 names stay for the page code. */
export const formatDateShort = formatDate;

export function yearOf(value: string | null | undefined): string {
  return value ? value.slice(0, 4) : '';
}

export const HORIZON_LABELS: Record<LifeItem['horizon'], string> = {
  this_year: 'This year',
  next_years: 'Next years',
  lifetime: 'Lifetime',
};

export const LIFE_STATUS_LABELS: Record<LifeItem['status'], string> = {
  dreaming: 'Dreaming',
  in_progress: 'In progress',
  done: 'Done',
};

/** "Page 120 of 300 · 40%" with page numbers, or "40% complete" without. */
export function bookProgressText(book: Pick<Book, 'progress_percent' | 'current_page' | 'total_pages'>): string {
  if (book.current_page !== null && book.current_page !== undefined && book.total_pages) {
    return `Page ${book.current_page} of ${book.total_pages} · ${book.progress_percent}%`;
  }
  return `${book.progress_percent}% complete`;
}

export const BOOK_STATUS_LABELS: Record<Book['status'], string> = {
  reading: 'Reading now',
  finished: 'Finished',
  want: 'Want to read',
};

/**
 * Give a count with the correct noun form. Example:
 * countLabel(1, 'book', 'books') gives "1 book".
 * countLabel(2, 'book', 'books') gives "2 books".
 * If the plural form is absent, the function adds "s".
 */
export function countLabel(
  count: number,
  singular: string,
  plural?: string,
): string {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

/**
 * Solid colours for generated book covers.
 *
 * The colours come from the site palette. Five covers use a
 * tint. One cover uses the strong accent colour. Each pair
 * gives a background colour and a text colour with good
 * contrast. The values match the light theme tokens in
 * global.css: --raised, --warning-soft, --accent-soft,
 * --track, --text, --accent, and --background. The cover
 * colour is data for 1 book, so the template writes the
 * literal value in the style. A token change needs a change
 * in this list too.
 */
export const CLOTH_COLOURS: readonly { background: string; text: string }[] = [
  { background: '#B92256', text: '#FFFFFF' },
  { background: '#FFCD4A', text: '#14204F' },
  { background: '#2F55B8', text: '#FFFFFF' },
  { background: '#F6C9DC', text: '#14204F' },
  { background: '#BFD6F2', text: '#14204F' },
  { background: '#14204F', text: '#FFFFFF' },
];

export function clothColour(title: string): string {
  let hash = 0;
  for (const ch of title) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return CLOTH_COLOURS[hash % CLOTH_COLOURS.length].background;
}

export interface NowEntry {
  key: 'now_reading' | 'now_drawing' | 'now_learning' | 'now_obsession';
  label: string;
  text: string;
}

export function nowEntries(settings: SiteSettings): NowEntry[] {
  const entries: NowEntry[] = [
    { key: 'now_reading', label: 'Reading', text: settings.now_reading },
    { key: 'now_drawing', label: 'Drawing', text: settings.now_drawing },
    { key: 'now_learning', label: 'Learning', text: settings.now_learning },
    { key: 'now_obsession', label: 'Current interest', text: settings.now_obsession },
  ];
  return entries.filter((entry) => entry.text.trim().length > 0);
}

/** Return true if the list has demo content. */
export function hasDemo(items: { is_demo: boolean }[]): boolean {
  return items.some((item) => item.is_demo);
}

/**
 * Calculate life in weeks for 90 years. The page shows the
 * result only if Settings has a birthdate.
 */
export function lifeInWeeks(birthdate: string): {
  totalWeeks: number;
  livedWeeks: number;
  ageYears: number;
} | null {
  // The count starts on day 1 of the month. A count from the real day would show that day to visitors.
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(birthdate)) return null;
  const born = new Date(`${birthdate.slice(0, 7)}-01T00:00:00Z`).getTime();
  if (Number.isNaN(born)) return null;
  const now = Date.now();
  if (born > now) return null;
  const totalWeeks = 90 * 52;
  const livedWeeks = Math.min(
    totalWeeks,
    Math.floor((now - born) / (7 * 24 * 60 * 60 * 1000)),
  );
  const ageYears = Math.floor(livedWeeks / 52);
  return { totalWeeks, livedWeeks, ageYears };
}

export interface DemoCounts {
  life_items: number;
  books: number;
  drawings: number;
  milestones: number;
  contact_messages: number;
  demo_mode: boolean;
}

export interface InboxCounts {
  unread: number;
  read: number;
  archived: number;
  total: number;
}

const EMPTY_DEMO: DemoCounts = {
  life_items: 0,
  books: 0,
  drawings: 0,
  milestones: 0,
  contact_messages: 0,
  demo_mode: false,
};
const EMPTY_INBOX: InboxCounts = { unread: 0, read: 0, archived: 0, total: 0 };

export interface SecurityState {
  totp_enabled: boolean;
  totp_pending: boolean;
  totp_enabled_at: string | null;
  recovery_codes_remaining: number;
  secret_encrypted: boolean;
  key_ready: boolean;
}

export interface AdminShell {
  auth: AuthStatus;
  settings: SiteSettings;
  stats: SiteStats;
  demo: DemoCounts;
  inbox: InboxCounts;
  turnstile: TurnstileStatus;
  security: SecurityState | null;
  redirect: string | null;
}

/** Get all data for the dashboard. Include the redirect path. */
export async function getAdminShell(request: Request): Promise<AdminShell> {
  const auth = await getAuthStatus(request);
  if (auth.setup_required) {
    const settings = await getSettings(request);
    return {
      auth,
      settings,
      stats: { ...EMPTY_STATS },
      demo: { ...EMPTY_DEMO },
      inbox: { ...EMPTY_INBOX },
      turnstile: { state: 'off', enabled: false, site_key: null },
      security: null,
      redirect: '/setup',
    };
  }
  if (!auth.authenticated) {
    const settings = await getSettings(request);
    return {
      auth,
      settings,
      stats: { ...EMPTY_STATS },
      demo: { ...EMPTY_DEMO },
      inbox: { ...EMPTY_INBOX },
      turnstile: { state: 'off', enabled: false, site_key: null },
      security: null,
      redirect: auth.totp_pending ? '/login?step=code' : '/login',
    };
  }
  const overview = await apiGet<{
    settings: SiteSettings;
    stats: SiteStats;
    demo: DemoCounts;
    inbox: InboxCounts;
    turnstile: TurnstileStatus;
    security: SecurityState | null;
  }>('/admin/overview', request);
  return {
    auth,
    settings: overview?.settings ?? { ...DEFAULT_SETTINGS },
    stats: overview?.stats ?? { ...EMPTY_STATS },
    demo: overview?.demo ?? { ...EMPTY_DEMO },
    inbox: overview?.inbox ?? { ...EMPTY_INBOX },
    turnstile: overview?.turnstile ?? {
      state: 'off',
      enabled: false,
      site_key: null,
    },
    security: overview?.security ?? null,
    redirect: null,
  };
}

/** Get a readable text colour for a generated cover colour. */
export function clothTextColour(background: string): string {
  const pair = CLOTH_COLOURS.find((cloth) => cloth.background === background);
  return pair ? pair.text : '#14204F';
}

/** The number of letters in the longest word. A display title gets its size from it. */
export function longestWord(text: string): number {
  return Math.max(6, ...text.split(/\s+/).map((word) => word.length));
}
