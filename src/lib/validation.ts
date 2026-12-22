/**
 * This file checks admin API request data.
 *
 * Each check function reads the JSON body.
 * The function returns clean data or a list of errors.
 * A partial check does not change missing fields.
 * A full check uses default values for missing fields.
 */
import { isValidEmail, normaliseEmail } from './crypto';
import { LOGO_PRESETS } from './logo';
import { SOCIAL_KINDS, inferSocialKind } from './socials';
import type {
  BookStatus,
  ContactStatus,
  Horizon,
  LadderStep,
  LifeStatus,
  NoteStatus,
  SocialLink,
} from './types';

export type Validation<T> =
  | { ok: true; data: T }
  | { ok: false; errors: string[] };

type Body = Record<string, unknown>;

function isBody(value: unknown): value is Body {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

class Checker {
  errors: string[] = [];
  constructor(
    private body: Body,
    private partial: boolean,
  ) {}

  has(field: string): boolean {
    return field in this.body && this.body[field] !== undefined;
  }

  string(
    field: string,
    options: { required?: boolean; max?: number; fallback?: string } = {},
  ): string | undefined {
    const max = options.max ?? 500;
    if (!this.has(field)) {
      if (this.partial) return undefined;
      if (options.required) this.errors.push(`${field} is required.`);
      return options.fallback ?? '';
    }
    const value = this.body[field];
    if (value === null && !options.required) return options.fallback ?? '';
    if (typeof value !== 'string') {
      this.errors.push(`${field} must be text.`);
      return undefined;
    }
    const trimmed = value.trim();
    if (options.required && trimmed.length === 0) {
      this.errors.push(`${field} is required.`);
    }
    if (trimmed.length > max) {
      this.errors.push(`${field} must be at most ${max} characters.`);
    }
    return trimmed;
  }

  /** A YYYY-MM-DD date or null. An empty value means no date. */
  date(field: string, options: { required?: boolean } = {}): string | null | undefined {
    if (!this.has(field)) {
      if (this.partial) return undefined;
      if (options.required) this.errors.push(`${field} is required.`);
      return null;
    }
    const value = this.body[field];
    if (value === null || value === '') {
      if (options.required) this.errors.push(`${field} is required.`);
      return null;
    }
    if (typeof value !== 'string' || !isValidDateString(value)) {
      this.errors.push(`${field} Enter a correct date in the format dd/mm/yyyy, for example 21/12/2026.`);
      return undefined;
    }
    return value;
  }

  enumValue<T extends string>(
    field: string,
    allowed: readonly T[],
    fallback: T,
  ): T | undefined {
    if (!this.has(field)) return this.partial ? undefined : fallback;
    const value = this.body[field];
    if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
      this.errors.push(`${field} must be one of: ${allowed.join(', ')}.`);
      return undefined;
    }
    return value as T;
  }

  integer(
    field: string,
    options: { min: number; max: number; fallback: number | null },
  ): number | null | undefined {
    if (!this.has(field)) return this.partial ? undefined : options.fallback;
    const value = this.body[field];
    if (value === null) {
      if (options.fallback === null) return null;
      this.errors.push(`${field} must be a number.`);
      return undefined;
    }
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      this.errors.push(`${field} must be a whole number.`);
      return undefined;
    }
    if (value < options.min || value > options.max) {
      this.errors.push(
        `${field} must be between ${options.min} and ${options.max}.`,
      );
      return undefined;
    }
    return value;
  }

  boolean(field: string, fallback = false): boolean | undefined {
    if (!this.has(field)) return this.partial ? undefined : fallback;
    const value = this.body[field];
    if (typeof value === 'boolean') return value;
    if (value === 0 || value === 1) return value === 1;
    this.errors.push(`${field} must be true or false.`);
    return undefined;
  }

  /** An R2 object key or null. The upload route returns the key. */
  imageKey(field: string): string | null | undefined {
    if (!this.has(field)) return this.partial ? undefined : null;
    const value = this.body[field];
    if (value === null || value === '') return null;
    if (
      typeof value !== 'string' ||
      value.length > 300 ||
      value.includes('..') ||
      value.startsWith('/')
    ) {
      this.errors.push(`${field} must be an image key from the upload route.`);
      return undefined;
    }
    return value;
  }
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function finish<T>(checker: Checker, data: T): Validation<T> {
  return checker.errors.length
    ? { ok: false, errors: checker.errors }
    : { ok: true, data };
}

function guardBody(input: unknown): Body | null {
  return isBody(input) ? input : null;
}

const NOT_OBJECT: Validation<never> = {
  ok: false,
  errors: ['Request body must be a JSON object.'],
};

export interface LifeItemInput {
  title?: string;
  horizon?: Horizon;
  status?: LifeStatus;
  next_rung?: string;
  ladder?: LadderStep[];
  target_date?: string | null;
  done_date?: string | null;
  proof_note?: string;
  plan_notes?: string;
  cover_image_key?: string | null;
  cover_image_alt?: string;
  proof_image_key?: string | null;
  proof_image_alt?: string;
  sort_order?: number | null;
}

export function validateLifeItem(
  input: unknown,
  partial: boolean,
): Validation<LifeItemInput> {
  const body = guardBody(input);
  if (!body) return NOT_OBJECT;
  const c = new Checker(body, partial);
  const data: LifeItemInput = {
    title: c.string('title', { required: !partial, max: 200 }),
    horizon: c.enumValue('horizon', ['this_year', 'next_years', 'lifetime'], 'lifetime'),
    status: c.enumValue('status', ['dreaming', 'in_progress', 'done'], 'dreaming'),
    next_rung: c.string('next_rung', { max: 300 }),
    target_date: c.date('target_date'),
    done_date: c.date('done_date'),
    proof_note: c.string('proof_note', { max: 2000 }),
    plan_notes: c.string('plan_notes', { max: 4000 }),
    cover_image_key: c.imageKey('cover_image_key'),
    cover_image_alt: c.string('cover_image_alt', { max: 300 }),
    proof_image_key: c.imageKey('proof_image_key'),
    proof_image_alt: c.string('proof_image_alt', { max: 300 }),
    sort_order: c.integer('sort_order', { min: -100000, max: 100000, fallback: 0 }),
  };
  if (c.has('ladder')) {
    data.ladder = validateLadder(body.ladder, c);
  } else if (!partial) {
    data.ladder = [];
  }
  // A done item with no date gets the current date.
  // The stats and timeline then show a correct date.
  if (data.status === 'done' && data.done_date === null && !partial) {
    data.done_date = new Date().toISOString().slice(0, 10);
  }
  return finish(c, stripUndefined(data));
}

function validateLadder(value: unknown, c: Checker): LadderStep[] | undefined {
  if (!Array.isArray(value)) {
    c.errors.push('ladder must be a list of steps.');
    return undefined;
  }
  if (value.length > 50) {
    c.errors.push('ladder can have at most 50 steps.');
    return undefined;
  }
  const steps: LadderStep[] = [];
  for (const entry of value) {
    if (typeof entry === 'string') {
      const label = entry.trim();
      if (label) steps.push({ label: label.slice(0, 300), done: false });
    } else if (isBody(entry) && typeof entry.label === 'string') {
      const label = entry.label.trim();
      if (label) {
        steps.push({ label: label.slice(0, 300), done: entry.done === true });
      }
    } else {
      c.errors.push('Each ladder step must have a label.');
      return undefined;
    }
  }
  return steps;
}

export interface BookInput {
  title?: string;
  author?: string;
  status?: BookStatus;
  progress_percent?: number | null;
  current_page?: number | null;
  total_pages?: number | null;
  rating?: number | null;
  note?: string;
  favourite?: boolean;
  started_at?: string | null;
  finished_at?: string | null;
  cover_image_key?: string | null;
  cover_image_alt?: string;
  sort_order?: number | null;
}

export function validateBook(input: unknown, partial: boolean): Validation<BookInput> {
  const body = guardBody(input);
  if (!body) return NOT_OBJECT;
  const c = new Checker(body, partial);
  const data: BookInput = {
    title: c.string('title', { required: !partial, max: 300 }),
    author: c.string('author', { max: 200 }),
    status: c.enumValue('status', ['reading', 'finished', 'want'], 'want'),
    progress_percent: c.integer('progress_percent', { min: 0, max: 100, fallback: 0 }),
    current_page: c.integer('current_page', { min: 0, max: 100000, fallback: null }),
    total_pages: c.integer('total_pages', { min: 1, max: 100000, fallback: null }),
    rating: c.integer('rating', { min: 1, max: 5, fallback: null }),
    note: c.string('note', { max: 2000 }),
    favourite: c.boolean('favourite'),
    started_at: c.date('started_at'),
    finished_at: c.date('finished_at'),
    cover_image_key: c.imageKey('cover_image_key'),
    cover_image_alt: c.string('cover_image_alt', { max: 300 }),
    sort_order: c.integer('sort_order', { min: -100000, max: 100000, fallback: 0 }),
  };
  // With both page numbers, the percentage comes from the pages.
  if (typeof data.current_page === 'number' && typeof data.total_pages === 'number') {
    if (data.current_page > data.total_pages) {
      c.errors.push('current_page The current page is more than the total pages.');
    } else {
      data.progress_percent = Math.round((data.current_page / data.total_pages) * 100);
    }
  }
  if (data.status === 'finished') {
    if (data.progress_percent === 0 && !partial) data.progress_percent = 100;
    if (data.finished_at === null && !partial) {
      data.finished_at = new Date().toISOString().slice(0, 10);
    }
  }
  return finish(c, stripUndefined(data));
}

export interface DrawingInput {
  title?: string;
  note?: string;
  image_key?: string | null;
  image_alt?: string;
  drawn_date?: string | null;
  sort_order?: number | null;
}

export function validateDrawing(
  input: unknown,
  partial: boolean,
): Validation<DrawingInput> {
  const body = guardBody(input);
  if (!body) return NOT_OBJECT;
  const c = new Checker(body, partial);
  const data: DrawingInput = {
    title: c.string('title', { max: 200 }),
    note: c.string('note', { max: 2000 }),
    image_key: c.imageKey('image_key'),
    image_alt: c.string('image_alt', { max: 300 }),
    drawn_date: c.date('drawn_date'),
    sort_order: c.integer('sort_order', { min: -100000, max: 100000, fallback: 0 }),
  };
  return finish(c, stripUndefined(data));
}

export interface MilestoneInput {
  title?: string;
  note?: string;
  date?: string | null;
  category?: string;
  image_key?: string | null;
  image_alt?: string;
  sort_order?: number | null;
}

export function validateMilestone(
  input: unknown,
  partial: boolean,
): Validation<MilestoneInput> {
  const body = guardBody(input);
  if (!body) return NOT_OBJECT;
  const c = new Checker(body, partial);
  const data: MilestoneInput = {
    title: c.string('title', { required: !partial, max: 200 }),
    note: c.string('note', { max: 2000 }),
    date: c.date('date', { required: !partial }),
    category: c.string('category', { max: 80 }),
    image_key: c.imageKey('image_key'),
    image_alt: c.string('image_alt', { max: 300 }),
    sort_order: c.integer('sort_order', { min: -100000, max: 100000, fallback: 0 }),
  };
  return finish(c, stripUndefined(data));
}

export interface NoteInput {
  title?: string;
  slug?: string;
  summary?: string;
  body?: string;
  status?: NoteStatus;
  published_at?: string | null;
  sort_order?: number | null;
}

/**
 * Make an address part from a title: lower case letters, digits and
 * hyphens. "My first note!" gives "my-first-note".
 */
export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

export function validateNote(
  input: unknown,
  partial: boolean,
): Validation<NoteInput> {
  const body = guardBody(input);
  if (!body) return NOT_OBJECT;
  const c = new Checker(body, partial);
  const title = c.string('title', { required: !partial, max: 200 });
  const rawSlug = c.string('slug', { max: 120 });
  let slug: string | undefined;
  if (rawSlug !== undefined) {
    slug = slugify(rawSlug || title || '');
    if (!slug && rawSlug) c.errors.push('slug must have a letter (a to z) or a digit.');
    // A title with no a to z letters gives no address. The server then makes one.
    if (!slug) slug = undefined;
  } else if (!partial && title) {
    slug = slugify(title);
  }
  const data: NoteInput = {
    title,
    slug,
    summary: c.string('summary', { max: 300 }),
    body: c.string('body', { max: 60000 }),
    status: c.enumValue('status', ['draft', 'published'], 'draft'),
    published_at: c.date('published_at'),
    sort_order: c.integer('sort_order', { min: -100000, max: 100000, fallback: 0 }),
  };
  return finish(c, stripUndefined(data));
}

export const SETTING_FIELDS = [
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
] as const;

export type SettingsInput = Partial<
  Record<(typeof SETTING_FIELDS)[number], string>
> & { social_links?: SocialLink[]; contact_form_enabled?: boolean };

const SETTING_MAX: Record<string, number> = {
  site_title: 120,
  display_name: 120,
  location: 120,
  time_zone: 64,
  hero_suffix: 60,
  tagline: 200,
  bio: 2000,
  footer_text: 500,
  now_reading: 300,
  now_drawing: 300,
  now_learning: 300,
  now_obsession: 300,
  contact_email: 254,
  contact_intro: 1000,
  privacy_text: 30000,
  terms_text: 30000,
  avatar_image_alt: 300,
  hero_image_alt: 300,
  now_image_alt: 300,
  logo_text: 24,
  aside_home: 120,
  aside_now: 120,
  aside_life: 120,
  aside_books: 120,
  aside_sketch: 120,
  aside_milestones: 120,
  aside_stats: 120,
  aside_contact: 120,
};

export function validateSettings(input: unknown): Validation<SettingsInput> {
  const body = guardBody(input);
  if (!body) return NOT_OBJECT;
  const c = new Checker(body, true);
  const data: SettingsInput = {};
  for (const field of SETTING_FIELDS) {
    if (!c.has(field)) continue;
    if (field === 'birthdate') {
      const value = c.date('birthdate');
      if (value !== undefined) data.birthdate = value ?? '';
    } else if (field === 'time_zone') {
      const value = c.string(field, { max: SETTING_MAX[field] });
      if (value !== undefined) {
        if (value && !isValidTimeZone(value)) {
          c.errors.push(
            'time_zone must be a valid IANA time zone name, or empty.',
          );
        } else {
          data[field] = value;
        }
      }
    } else if (field === 'contact_email') {
      const value = c.string(field, { max: 254 });
      if (value !== undefined) {
        if (value && !isValidEmail(value)) {
          c.errors.push('contact_email must be a valid email address, or empty.');
        } else {
          data[field] = value ? normaliseEmail(value) : '';
        }
      }
    } else if (field === 'logo_preset') {
      const value = c.enumValue('logo_preset', LOGO_PRESETS, 'initial-square');
      if (value !== undefined) data[field] = value;
    } else if (field.endsWith('_image_key')) {
      const value = c.imageKey(field);
      if (value !== undefined) data[field] = value ?? '';
    } else {
      const value = c.string(field, { max: SETTING_MAX[field] ?? 500 });
      if (value !== undefined) data[field] = value;
    }
  }
  if (c.has('contact_form_enabled')) {
    const value = c.boolean('contact_form_enabled');
    if (value !== undefined) data.contact_form_enabled = value;
  }
  if (c.has('social_links')) {
    const links = validateSocialLinks(body.social_links, c);
    if (links) data.social_links = links;
  }
  const unknown = Object.keys(body).filter(
    (key) =>
      !(SETTING_FIELDS as readonly string[]).includes(key) &&
      key !== 'social_links' &&
      key !== 'contact_form_enabled',
  );
  if (unknown.length) {
    c.errors.push(`Unknown settings: ${unknown.join(', ')}.`);
  }
  if (Object.keys(data).length === 0 && c.errors.length === 0) {
    c.errors.push('The request has no settings.');
  }
  return finish(c, data);
}

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function validateSocialLinks(value: unknown, c: Checker): SocialLink[] | undefined {
  if (!Array.isArray(value)) {
    c.errors.push('social_links must be a list of {label, url}.');
    return undefined;
  }
  if (value.length > 16) {
    c.errors.push('social_links can have at most 16 entries.');
    return undefined;
  }
  const links: SocialLink[] = [];
  for (const entry of value) {
    if (
      !isBody(entry) ||
      typeof entry.label !== 'string' ||
      typeof entry.url !== 'string'
    ) {
      c.errors.push('Each social link must have a label and a URL.');
      return undefined;
    }
    const label = entry.label.trim().slice(0, 60);
    const url = entry.url.trim();
    // An empty row hides a platform. Remove empty rows.
    if (!label && !url) continue;
    if (!label || !/^(https?:\/\/|mailto:)/i.test(url) || url.length > 500) {
      c.errors.push('Each social link URL must start with https://, http://, or mailto:.');
      return undefined;
    }
    if (url.toLowerCase().startsWith('mailto:') && !isValidEmail(url.slice(7).split('?')[0])) {
      c.errors.push('An email social link must have mailto: and a valid email address.');
      return undefined;
    }
    const kind =
      typeof entry.kind === 'string' &&
      (SOCIAL_KINDS as string[]).includes(entry.kind)
        ? (entry.kind as SocialLink['kind'])
        : inferSocialKind({ label, url });
    links.push({ label, url, kind });
  }
  return links;
}

export interface ContactInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

/** A short contact message can have this number of links. */
export const CONTACT_MAX_LINKS = 3;

export function countLinks(text: string): number {
  return (text.match(/https?:\/\/|www\./gi) ?? []).length;
}

/**
 * This function checks public contact form data.
 * Each error starts with a field name.
 * The page shows each error near the correct field.
 * The API route checks spam data.
 * The route returns 1 general error for spam data.
 */
export function validateContact(input: unknown): Validation<ContactInput> {
  const body = guardBody(input);
  if (!body) return NOT_OBJECT;
  const c = new Checker(body, false);
  const name = c.string('name', { required: true, max: 100 }) ?? '';
  const emailRaw = c.string('email', { required: true, max: 254 }) ?? '';
  const subject = c.string('subject', { max: 160 }) ?? '';
  const message = c.string('message', { required: true, max: 5000 }) ?? '';
  if (name && name.length < 2) c.errors.push('name must be at least 2 characters.');
  if (/https?:\/\/|www\./i.test(name)) c.errors.push('name must not contain a link.');
  if (emailRaw && !isValidEmail(emailRaw)) {
    c.errors.push('email must be a valid email address.');
  }
  if (message && message.length < 10) {
    c.errors.push('message must be at least 10 characters. Write more text.');
  }
  return finish(c, {
    name,
    email: emailRaw ? normaliseEmail(emailRaw) : '',
    subject,
    message,
  });
}

export function validateContactStatus(
  input: unknown,
): Validation<{ status: ContactStatus }> {
  const body = guardBody(input);
  if (!body) return NOT_OBJECT;
  const c = new Checker(body, false);
  const status = c.enumValue(
    'status',
    ['unread', 'read', 'archived'] as const,
    'read',
  );
  if (!c.has('status')) c.errors.push('status is required.');
  return finish(c, { status: status ?? 'read' });
}

function stripUndefined<T extends object>(data: T): T {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  ) as T;
}
