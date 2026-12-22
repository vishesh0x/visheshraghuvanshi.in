/**
 * Worker bindings and environment variables.
 *
 * The wrangler.toml file declares the bindings.
 * Set secrets with `wrangler secret put` in production.
 * Set secrets in the .dev.vars file for local use.
 * The browser does not receive these values.
 */
export interface AppEnv {
  /** The D1 database stores content, settings, the admin user, and sessions. */
  DB: D1Database;
  /** The R2 bucket stores uploaded images. */
  MEDIA: R2Bucket;
  /** The Astro Cloudflare adapter adds the static assets binding. */
  ASSETS?: Fetcher;

  /**
   * This secret controls the first setup.
   * The secret needs 32 characters or more.
   * Delete the secret after setup.
   */
  SETUP_TOKEN?: string;
  /**
   * This secret is necessary for TOTP enrolment.
   * The secret needs 32 characters or more.
   * Set the secret before enrolment to encrypt the TOTP secret.
   * The site uses AES-GCM encryption for the stored TOTP secret.
   * Do not change or remove the secret after enrolment.
   * A change makes TOTP codes invalid.
   * Recovery codes still work after a change.
   *
   * With no secret, enrolment stops with an error.
   * Read the README section "Two-factor authentication".
   */
  TOTP_SECRET_KEY?: string;
  /** The value "on" enables /cdn-cgi/image/ URLs. Other values serve original images. */
  IMAGE_TRANSFORMS?: string;
  /**
   * This public Turnstile site key is a Worker variable.
   * The site can show the key to the public.
   * Set this key and TURNSTILE_SECRET_KEY to enable Turnstile.
   * The contact form and login page then need a valid Turnstile token.
   * With no keys, a honeypot field and rate limits protect the forms.
   * With 1 key only, the forms do not work.
   */
  TURNSTILE_SITE_KEY?: string;
  /** This secret key verifies Turnstile tokens on the server. Do not show the key. */
  TURNSTILE_SECRET_KEY?: string;
}

export type Horizon = 'this_year' | 'next_years' | 'lifetime';
export type LifeStatus = 'dreaming' | 'in_progress' | 'done';
export type BookStatus = 'reading' | 'finished' | 'want';

export type NoteStatus = 'draft' | 'published';

export interface LadderStep {
  label: string;
  done: boolean;
}

export type SocialKind =
  | 'instagram'
  | 'github'
  | 'x'
  | 'linkedin'
  | 'youtube'
  | 'email'
  | 'website'
  | 'custom';

export interface SocialLink {
  label: string;
  url: string;
  /**
   * The platform kind controls the icon.
   * Old links can have no kind value.
   * The site finds the kind from the label or URL.
   * Read the src/lib/socials.ts file for the rules.
   */
  kind?: SocialKind;
}

export type ContactStatus = 'unread' | 'read' | 'archived';

/** The dashboard Settings page has these logo choices. The upload choice uses logo_image_key. */
export type LogoPreset =
  | 'initial-square'
  | 'initial-circle'
  | 'asterisk'
  | 'wordmark'
  | 'upload';

/** A public contact form message. The dashboard inbox shows the message. */
export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

/** All editable site text is in this type. Edit the text in the dashboard. */
export interface SiteSettings {
  site_title: string;
  display_name: string;
  /** Place name for the clock. An empty value hides the clock. */
  location: string;
  /** IANA time zone name for the clock. An empty value hides the clock. */
  time_zone: string;
  /** Short text after the name in the home page title. */
  hero_suffix: string;
  tagline: string;
  bio: string;
  footer_text: string;
  /** A YYYY-MM-DD date or an empty value. A date enables the life-in-weeks view. */
  birthdate: string;
  now_reading: string;
  now_drawing: string;
  now_learning: string;
  now_obsession: string;
  social_links: SocialLink[];
  /** The contact and legal pages show this email address. An empty value hides the address. */
  contact_email: string;
  /** The first text on the contact page. */
  contact_intro: string;
  /** A false value hides the form. The contact page then shows social links and email. */
  contact_form_enabled: boolean;
  /** Editable text for the /privacy page. The first text is not legal advice. */
  privacy_text: string;
  /** Editable text for the /terms page. The first text is not legal advice. */
  terms_text: string;
  avatar_image_key: string;
  avatar_image_alt: string;
  hero_image_key: string;
  hero_image_alt: string;
  /** An optional image for the Now page. */
  now_image_key: string;
  now_image_alt: string;
  /** A preset style, custom text, or an uploaded image. */
  logo_preset: LogoPreset;
  /** The uploaded logo image in R2. The site uses the image for the 'upload' preset. */
  logo_image_key: string;
  /** A 1200 x 630 PNG for link previews. The Settings page makes it. */
  share_image_key: string;
  /** The date (yyyy-mm-dd) of the last change to a Now entry. The server sets it. */
  now_updated_at: string;
  /**
   * Custom letter or short text for the logo.
   * An empty value uses the first letter of display_name.
   * The wordmark style uses the full name for an empty value.
   */
  logo_text: string;
  /** Italic margin notes. Each section has 1 note. Edit the notes in Settings. */
  aside_home: string;
  aside_now: string;
  aside_life: string;
  aside_books: string;
  aside_sketch: string;
  aside_milestones: string;
  aside_stats: string;
  aside_contact: string;
  /** A true value means the site uses sample settings. */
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
  /** Long plan notes. The item page shows the notes. */
  plan_notes: string;
  /** An optional cover image. */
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
  /** The page the owner is on, if the owner wrote it. */
  current_page: number | null;
  /** The number of pages in the book, if the owner wrote it. */
  total_pages: number | null;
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

/** An article that the owner writes. Only a published note is public. */
export interface Note {
  id: string;
  title: string;
  /** The address part: /notes/{slug}. */
  slug: string;
  /** 1 or 2 sentences for lists, search results and link previews. */
  summary: string;
  /** Plain text. A blank line starts a paragraph. Read src/lib/note-text.ts. */
  body: string;
  status: NoteStatus;
  /** An ISO date. The site sets it at the first publish if it is empty. */
  published_at: string | null;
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
