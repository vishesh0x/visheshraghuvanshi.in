/**
 * Server-side helpers for the public pages and dashboard shells.
 *
 * Pages render on the server by calling the Hono app in-process with
 * the visitor's cookie forwarded, so public pages, auth state and the
 * API can never drift apart. Client-side dashboard code talks to the
 * same endpoints over HTTP (see src/scripts/api.ts).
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
  SiteSettings,
} from './types';

export type { SiteStats };

export interface AuthStatus {
  setup_required: boolean;
  authenticated: boolean;
  admin: { email: string } | null;
  /** Password passed, TOTP code still owed. */
  totp_pending: boolean;
}

export interface HomeData {
  settings: SiteSettings;
  stats: SiteStats;
  life_items: LifeItem[];
  books: Book[];
  drawings: Drawing[];
  milestones: Milestone[];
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
  demo_mode: false,
};

/** Call the Hono API in-process, forwarding the session cookie. */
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

/** Settings plus the public Turnstile widget config, for form pages. */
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
 * The owner contact email shown on contact and legal pages: the
 * explicit Settings field first, then an email social link.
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

/** Resized image URL for a stored key, with transform fallback. */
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
 * Responsive srcset for a stored key, through the same image
 * transformation helper (originals when transforms are off, so every
 * candidate is the same file and the browser just picks one).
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

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = MONTHS.map((month) => month.slice(0, 3));

/** "20 December 2026" from a YYYY-MM-DD string. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** "20 Dec 2026" from a YYYY-MM-DD string. */
export function formatDateShort(value: string | null | undefined): string {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

export function yearOf(value: string | null | undefined): string {
  return value ? value.slice(0, 4) : '';
}

export const HORIZON_LABELS: Record<LifeItem['horizon'], string> = {
  this_year: 'This year',
  next_years: 'Next few years',
  lifetime: 'In this lifetime',
};

export const LIFE_STATUS_LABELS: Record<LifeItem['status'], string> = {
  dreaming: 'Dreaming',
  in_progress: 'In progress',
  done: 'Done',
};

export const BOOK_STATUS_LABELS: Record<Book['status'], string> = {
  reading: 'Reading now',
  finished: 'Finished',
  want: 'Want to read',
};

/** Flat colour blocks for generated book covers, flagship palette. */
const CLOTH = ['#2440D8', '#D64515', '#171512', '#6B4E71', '#F2B705', '#E86A92'];

export function clothColour(title: string): string {
  let hash = 0;
  for (const ch of title) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return CLOTH[hash % CLOTH.length];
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
    { key: 'now_obsession', label: 'Obsessed with', text: settings.now_obsession },
  ];
  return entries.filter((entry) => entry.text.trim().length > 0);
}

/** True when any row in the list is still untouched demo content. */
export function hasDemo(items: { is_demo: boolean }[]): boolean {
  return items.some((item) => item.is_demo);
}

/**
 * Life in weeks: 90 years of weeks, lived vs ahead. Only rendered
 * when the owner set a birthdate in Settings.
 */
export function lifeInWeeks(birthdate: string): {
  totalWeeks: number;
  livedWeeks: number;
  ageYears: number;
} | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) return null;
  const born = new Date(`${birthdate}T00:00:00Z`).getTime();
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

/** Everything the dashboard chrome needs, plus where to bounce to. */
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

/** Readable text colour on a generated cover colour block. */
export function clothTextColour(background: string): string {
  return background === '#F2B705' || background === '#E86A92'
    ? '#171512'
    : '#FFF6EC';
}
