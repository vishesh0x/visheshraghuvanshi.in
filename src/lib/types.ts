/**
 * Worker bindings and environment variables.
 *
 * Bindings are declared in wrangler.toml. Secrets are set with
 * `wrangler secret put` in production and in .dev.vars locally.
 * Nothing in here is ever sent to the browser.
 */
export interface AppEnv {
  /** D1 database: content, settings, admin user, sessions. */
  DB: D1Database;
  /** R2 bucket: uploaded images. */
  MEDIA: R2Bucket;
  /** Static assets binding added by the Astro Cloudflare adapter. */
  ASSETS?: Fetcher;

  /** Secret. Gates the one-time first-run setup. Delete after setup. */
  SETUP_TOKEN?: string;
  /**
   * Secret, optional. When set before TOTP enrolment, the TOTP
   * secret stored in D1 is AES-GCM encrypted with a key derived from
   * this value. Set it once and keep it: changing or removing it
   * after enrolment means TOTP codes stop verifying (recovery codes
   * still work). Without it the TOTP secret is stored in D1 as plain
   * base32. See README "Two-factor authentication".
   */
  TOTP_SECRET_KEY?: string;
  /** "on" enables /cdn-cgi/image/ URLs, anything else serves originals. */
  IMAGE_TRANSFORMS?: string;
}

export type Horizon = 'this_year' | 'next_years' | 'lifetime';
export type LifeStatus = 'dreaming' | 'in_progress' | 'done';
export type BookStatus = 'reading' | 'finished' | 'want';

export interface LadderStep {
  label: string;
  done: boolean;
}

export interface SocialLink {
  label: string;
  url: string;
}

/** Every piece of site copy lives here so a forker edits it in the dashboard. */
export interface SiteSettings {
  site_title: string;
  display_name: string;
  tagline: string;
  bio: string;
  footer_text: string;
  /** YYYY-MM-DD or empty. Powers the life-in-weeks view when set. */
  birthdate: string;
  now_reading: string;
  now_drawing: string;
  now_learning: string;
  now_obsession: string;
  social_links: SocialLink[];
  avatar_image_key: string;
  avatar_image_alt: string;
  hero_image_key: string;
  hero_image_alt: string;
  /** Optional photo for the Now page, shown as a taped print. */
  now_image_key: string;
  now_image_alt: string;
  /** True while untouched demo settings are in place. */
  demo_mode: boolean;
}

export interface LifeItem {
  id: string;
  title: string;
  horizon: Horizon;
  status: LifeStatus;
  next_rung: string;
  ladder: LadderStep[];
  target_date: string | null;
  done_date: string | null;
  proof_note: string;
  /** Longer plan notes, shown on the item detail page. */
  plan_notes: string;
  /** Optional cover or inspiration image. */
  cover_image_key: string | null;
  cover_image_url: string | null;
  cover_image_alt: string;
  proof_image_key: string | null;
  proof_image_url: string | null;
  proof_image_alt: string;
  sort_order: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  progress_percent: number;
  rating: number | null;
  note: string;
  favourite: boolean;
  started_at: string | null;
  finished_at: string | null;
  cover_image_key: string | null;
  cover_image_url: string | null;
  cover_image_alt: string;
  sort_order: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Drawing {
  id: string;
  title: string;
  note: string;
  image_key: string | null;
  image_url: string | null;
  image_alt: string;
  drawn_date: string | null;
  sort_order: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  title: string;
  note: string;
  date: string;
  category: string;
  image_key: string | null;
  image_url: string | null;
  image_alt: string;
  sort_order: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}
