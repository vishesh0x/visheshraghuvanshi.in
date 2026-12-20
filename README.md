# visheshraghuvanshi.in

A personal site with a life list, books, a sketchbook, milestones, a "now"
section, a contact page with a dashboard inbox, privacy and terms pages,
and a dashboard to edit all of it. Each section is its own page
(`/now`, `/life-list`, `/bookshelf`, `/sketchbook`, `/milestones`,
`/dashboard` for stats, `/contact`, `/privacy`, `/terms`), and every dream, book and milestone has a
shareable detail page (`/life-list/<id>`, `/bookshelf/<id>`,
`/milestones/<id>`) with breadcrumbs, prev and next links, and Open
Graph meta. Images are optional everywhere: a cover or inspiration
image and a proof photo on life items, a photo on milestones, a cover
on books, and avatar, hero and Now images in settings, each with
editable alt text. No image means no placeholder, the page just
reads as text. One Cloudflare Worker serves the
public site, the dashboard and the API.

The idea: fork it, deploy it, log in, and make it yours from the dashboard.
No content lives in code. A fresh install seeds clearly labelled demo data
for a fictional "Sample Person" so every page works on day one; you replace
it piece by piece, then clear whatever demo data is left with one click.

Licence: MIT. See [LICENSE](LICENSE).

## Stack

- [Astro](https://astro.build) 7, server-rendered, Cloudflare adapter
- [Hono](https://hono.dev) API mounted at `/api/*` (contract in [API.md](API.md))
- Cloudflare D1 for content, settings, the admin account and sessions
- Cloudflare R2 for uploaded images, served from `/media/<key>`
- Cloudflare image transformations (`/cdn-cgi/image/...`) for resized
  variants, with automatic fallback to the original image
- TOTP two-factor authentication (authenticator app) with recovery codes.
  No email service anywhere: recovery is recovery codes, or a manual
  database reset by the site owner (see "Locked out")
- Contact form that stores messages in D1 for the dashboard inbox, with a
  honeypot, spam checks and rate limiting, plus optional Cloudflare
  Turnstile when the owner sets keys (see "Spam protection with Turnstile")

Everything runs as a single Worker. No separate API server, no build-time
content fetching, no CMS account, no third-party account of any kind.

Design: an annotated printed index. Floating pill navbar, chapter
framing with italic serif margin notes, a contents index with honest
counts, and a vermilion poster footer with a live Indore clock.
Vermilion, cobalt and marigold on warm white, near-black in dark mode.
Type is Bricolage Grotesque, Archivo, Instrument Serif italic and
Space Mono, all OFL and self-hosted via Fontsource. Animated
geometric icons, one vermilion part each, reduced-motion safe.

## Fork it and make it yours

### 1. Fork and clone

Fork this repo on GitHub, then clone your fork.

### 2. Create the Cloudflare resources

You do not have to. `wrangler.toml` declares the D1 binding `DB`
(with a `database_name` but no `database_id`) and the R2 binding
`MEDIA` (with no `bucket_name`), so Wrangler auto-provisions both
on the first deploy, including in Cloudflare Workers Builds when
the repo is imported from GitHub. Auto-provisioning only triggers
when those ids are omitted: a placeholder `database_id`, or a
`bucket_name` for a bucket that does not exist yet, makes the
deploy fail instead. In dashboard deploys the created database id
and bucket name are shown under the Worker, Settings, Bindings;
they are not written back to this repo.

Rename things to your own first if you like: edit `name` and
`database_name` in `wrangler.toml`. If you would rather create
the resources yourself:

```sh
npm install
npx wrangler login
npx wrangler d1 create your-database-name
npx wrangler r2 bucket create your-bucket-name
```

then paste the printed `database_id` and add the `bucket_name`
under the matching bindings in `wrangler.toml`.

Tables are created automatically on first run, and columns added in later
versions are applied to an older database the same way, so there is no
migration step to forget. The files in `migrations/` exist if you prefer
running migrations explicitly (`npm run db:migrate:remote`).

### 3. Set secrets

```sh
npx wrangler secret put SETUP_TOKEN
```

Pick a long random string. It gates the one-time setup page so nobody else
can claim your site before you do. You can delete it after setup.

That is the only required secret. Two optional extras. For spam
protection on the contact form and login, Cloudflare Turnstile keys
(see "Spam protection with Turnstile" below for the exact steps).
For two-factor authentication:

```sh
npx wrangler secret put TOTP_SECRET_KEY
```

If this is set before you enrol in two-factor authentication, the TOTP
secret stored in D1 is encrypted with a key derived from it. See
"Two-factor authentication" below for the trade-off. There is no email
service to set up, and no password reset email: account recovery is
recovery codes, or the manual reset under "Locked out".

### 4. Deploy

Either from your machine:

```sh
npm run deploy
```

Or connect the repo in the Cloudflare dashboard (Workers & Pages,
Create, Import a repository) and let Workers Builds build on
every push. Use exactly these settings:

| Setting | Value |
| --- | --- |
| Root directory | `/` (the repo root) |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Node version | 22 or newer (the project needs `>=22.12.0`; set `NODE_VERSION` to `22` in build variables if the default is older) |

The build writes client assets to `dist/client` and the server
entry to `dist/server/entry.mjs`, and leaves a redirect at
`.wrangler/deploy/config.json` so `wrangler deploy` picks up the
generated config with the right assets directory and bindings.
Always build before deploying; deploying a stale or missing
`dist` ships the wrong thing.

Bindings come from `wrangler.toml` and D1 plus R2 are
auto-provisioned on the first deploy (step 2). Then add, in the
Worker, Settings, Variables and Secrets:

- `SETUP_TOKEN` as a secret. Required before first-run setup.
- `TURNSTILE_SITE_KEY` as a plain variable plus
  `TURNSTILE_SECRET_KEY` as a secret, if you want the Turnstile
  spam check (see "Spam protection with Turnstile"; the widget
  must allow your domain, and the workers.dev preview hostname if
  you use it).
- `TOTP_SECRET_KEY` as a secret, optional, before enrolling in
  two-factor authentication.

Attach the domain under the Worker, Settings, Domains & Routes,
Add, Custom domain (step 7).

Troubleshooting: if your domain shows only "Hello world", that is
the placeholder Worker Cloudflare creates before any code is
deployed. It means the Worker was created before the code was
pushed, or the build settings above are wrong, so no real deploy
has landed yet. Fix the settings, then trigger a fresh deploy:
push a new commit, or in the dashboard open the Worker,
Deployments, and retry the latest build. Watch the build log: it
should run `npm run build`, then `wrangler deploy`, and mention
provisioning or binding the D1 database and R2 bucket. If the
log shows neither, the deploy command is not running Wrangler
against this repo.

### 5. First-run setup

Visit `/setup` on your deployed site, enter the setup token, your email and
a password. That creates the single admin account, seeds the demo content
and logs you into the dashboard. The setup page then walks through making
the site yours, including turning on two-factor authentication. Delete the
`SETUP_TOKEN` secret afterwards.

### 6. Make it yours from the dashboard

Everything is editable, nothing needs code:

- Settings: site title, your name, tagline, bio, footer text, birthdate
  (for life-in-weeks), the four Now entries, social links (Instagram,
  GitHub, X, LinkedIn, YouTube, email, website, plus custom rows; empty
  rows stay hidden), contact intro, owner contact email, the contact
  form on/off switch, the privacy and terms text, and avatar, hero and
  Now page images with alt text
- Logo (in Settings): a clean generic mark by default, your initial in
  a rounded square. Switch to an initial in a circle, an asterisk, a
  plain wordmark, your own letter or short text, or an uploaded image,
  with a live preview. The chosen logo shows in the navbar, footer and
  dashboard, and becomes the browser tab icon and social preview
- Annotation asides (in Settings): the italic margin note for each
  chapter, home through contact, with dry defaults you can rewrite or
  clear
- Inbox: messages from the contact page, with unread counts, read and
  unread, archive, delete, and reply through your own mail app
- Life list: dreams by horizon (this year, next years, lifetime), status,
  next rung, ladder steps, plan notes, target and done dates, an optional
  cover or inspiration image, and a proof note and photo, each image with
  alt text. Every dream gets its own page at `/life-list/<id>`
- Books: reading, finished and want-to-read, progress, rating, favourites,
  notes, covers with alt text, and a page per book at `/bookshelf/<id>`
- Sketchbook: drawings with images, alt text and dates
- Milestones: dated moments with category, note and an optional photo
  with alt text, and a page per milestone at `/milestones/<id>`

Edit the sample entries or delete them. When nothing sample is left, use
**Clear demo data** in the dashboard to remove any remaining demo rows in
one click. Your own entries and edits are never touched by it. There is
also a reseed option if you want the demo back.

Nothing about the original owner is hardcoded: the footer socials,
including a portfolio or .cv website link, all come from Settings, so a
fork can remove every trace of the sample person from the dashboard.

### 7. Custom domain

In the Cloudflare dashboard, open your Worker, then Settings, Domains &
Routes, Add, Custom domain, and enter your domain. The domain's DNS must be
on Cloudflare; the record and certificate are handled for you. No config
change is needed for the domain itself.

For resized images, enable transformations for your zone: Cloudflare
dashboard, Images, Transformations, enable for your domain. Until then, or
on a workers.dev URL, originals are served, which still works. Set
`IMAGE_TRANSFORMS = "off"` in `wrangler.toml` to always serve originals.

## Contact page and inbox

`/contact` carries a form (name, email, optional subject, message) and
your social links with icons; the same socials show in the footer.
Submissions are stored in D1 (`contact_messages`) and read in the
dashboard under **Inbox**: unread badge in the nav and overview, open to
read (opening marks it read), mark read or unread, archive, delete, and
reply through a `mailto:` link in your own mail app. No email is sent by
the Worker and there is no mailing list.

Spam defence is layered and needs no third party by default: a honeypot
field, link-count and timing checks, and D1 rate limiting (5 attempts
per connection per hour, counting turned-away spam too; only a hash of
the IP address is stored). In Settings you can edit the contact intro
and owner contact email, or switch the form off entirely, in which case
the page shows your socials and email instead and the API refuses
submissions. A fresh install seeds one clearly dummy inbox message so
you can see how it works; clear-demo removes it.

## Spam protection with Turnstile

Optional, and recommended once the site is public. When both keys are
set, the contact form and the login form show a Cloudflare Turnstile
widget (theme matched to the site) and the API verifies the token with
Cloudflare before storing a message or checking a password. A failed,
missing or unverifiable token is rejected; verification never fails
open, and captcha failures do not count toward the login lockout. When
neither key is set, nothing third-party loads and the honeypot plus
rate limiting protect the forms. Setting only one key is treated as
half configured: the dashboard Settings page says so, and the forms
pause with a clear error rather than running unprotected.

Exact steps:

1. In the Cloudflare dashboard, open **Turnstile** (under the account,
   not a zone) and choose **Add widget**. Name it after your site.
2. Add the hostnames the widget may run on: your domain, for example
   `visheshraghuvanshi.in`, plus `www.visheshraghuvanshi.in` if you use
   it. Add your `*.workers.dev` preview hostname too if you want the
   check working on preview deploys, and `localhost` if you want it in
   local development. Hostnames not listed here will fail the check.
3. Pick the **Managed** widget mode and create the widget. Cloudflare
   shows a **Site Key** (public) and a **Secret Key** (private).
4. Put the site key in `wrangler.toml` under `[vars]` as
   `TURNSTILE_SITE_KEY = "..."` (or add it as a Worker variable in the
   dashboard under Settings, Variables and Secrets). It is public by
   design and is sent to the browser.
5. Set the secret key as a Worker secret, never in code or vars:

   ```sh
   npx wrangler secret put TURNSTILE_SECRET_KEY
   ```

6. Redeploy (`npm run deploy`), then open dashboard **Settings**: the
   Turnstile status box should say the check is on. Send yourself a
   test message from `/contact` and log out and back in to see both
   widgets pass.

For local trying-out, Cloudflare publishes test keys that always pass
(site key `1x00000000000000000000AA`, secret
`1x0000000000000000000000000000000AA`) and always fail (site key
`2x00000000000000000000AB`, secret `2x0000000000000000000000000000000AA`).
Put them in `.dev.vars` to see the widget locally; never ship test keys
to production.

## Privacy and terms pages

`/privacy` and `/terms` render text stored in Settings, seeded with
plain starter text that matches how the site actually behaves: contact
messages in D1, the admin account and TOTP, essential cookies only
(session, plus a short pending-login cookie; the theme choice is local
storage, not a cookie), no analytics or tracking by default and so no
cookie banner, Cloudflare hosting, R2 uploads, retention, and GDPR style
data rights including asking for a contact message to be deleted. The
owner contact email from Settings is filled in wherever the text says
`{{contact_email}}`, alongside `{{display_name}}` and `{{site_title}}`.

The seeded text is a starter, not legal advice. Read it in Settings,
make it yours, and add anything your local law requires. If you ever
add analytics, embeds or a newsletter, the privacy text and consent
setup need updating first, because the current text promises there are
none.

## Two-factor authentication

Optional, and recommended. In the dashboard, open **Security**, confirm
your password, and scan the QR code with any authenticator app (or type
the secret in by hand). Enter the 6 digit code the app shows to confirm;
nothing changes until that code checks out. You then get 10 recovery
codes, shown once. Save them somewhere that is not only on the phone.

How it works:

- Standard TOTP (RFC 6238): 30 second window, 6 digits, one step of clock
  drift accepted either way. Codes are single-use; an accepted code
  cannot be replayed inside its window.
- Login is two steps when two-factor is on. A correct password creates a
  short-lived pending login (5 minutes, 5 wrong codes allowed) and no
  session. Only a valid authenticator or recovery code creates the
  session. Code attempts are rate limited like password attempts.
- Recovery codes are stored only as SHA-256 hashes and each works once.
  Generate a fresh set any time in Security (password plus a current
  code); the old set stops working immediately.
- Turning two-factor off also needs the password plus a current
  authenticator or recovery code, and signs out other sessions.
- The QR code is drawn in the browser from the otpauth URL. The secret
  is never sent to any QR or third-party service.

Where the secret lives, honestly: the TOTP secret must be readable by
the server to verify codes, so it is stored in D1 in the `admin_users`
row. If the optional `TOTP_SECRET_KEY` secret is set on the Worker
before enrolment, the stored value is AES-GCM encrypted with a key
derived from it, so a leaked database on its own does not reveal the
secret. Set that key once and keep it: changing or removing it after
enrolment means authenticator codes stop verifying (recovery codes
still work, and you can turn two-factor off with one and enrol again).
Without the key, the secret sits in D1 as plain base32, protected by
your Cloudflare account access. Either way, recovery codes are hashed.

## Locked out

There is no email reset. Two ways back in:

1. **Lost phone, two-factor on:** use a recovery code in place of the
   6 digit code at login. Then generate fresh recovery codes in
   Security, or turn two-factor off and enrol the new phone.
2. **Forgot the password, or lost phone and codes:** with access to the
   Cloudflare account, clear the admin account in D1 and run first-run
   setup again. Journal content, settings and images are untouched;
   only the admin row, its sessions, pending logins and recovery codes
   go.

```sh
# 1. Set a fresh setup token on the Worker.
npx wrangler secret put SETUP_TOKEN

# 2. Clear the admin account (use your own database name if you
#    renamed it). This is the exact SQL; nothing else is deleted.
npx wrangler d1 execute visheshraghuvanshi-in --remote --command "DELETE FROM recovery_codes; DELETE FROM pending_logins; DELETE FROM sessions; DELETE FROM admin_users;"
```

Then visit `/setup` on the site, enter the new setup token, and create
the admin account again with a new password. Two notes: setup also
reseeds demo content only if no demo rows exist, so a site whose demo
data was cleared gets sample entries back (clear them again in the
dashboard; your own entries are not touched). And once you are back
in, turn two-factor on again and delete the `SETUP_TOKEN` secret.

For a local database, the same command with `--local` instead of
`--remote` clears the local admin.

## Local development

```sh
npm install
cp .dev.vars.example .dev.vars   # set SETUP_TOKEN in .dev.vars
npm run dev
```

Astro dev runs the Worker locally with local D1 and R2 state (miniflare),
so setup, login, uploads and the whole API work offline. Visit
`http://localhost:4321/setup` first.

Useful scripts:

| Script | What it does |
| --- | --- |
| `npm run dev` | Local dev server with local D1 and R2 |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |
| `npm run deploy` | Build and deploy with Wrangler |
| `npm run typecheck` | Astro check plus TypeScript |
| `npm test` | Vitest: unit tests plus API integration tests |
| `npm run db:migrate:local` | Apply migrations to the local D1 |
| `npm run db:migrate:remote` | Apply migrations to the production D1 |

## How it fits together

```
src/pages/api/[...path].ts   mounts the Hono app at /api/*
src/pages/media/[...key].ts  serves images from R2
src/server/app.ts            all API routes
src/lib/schema.ts            tables, created on first run
src/lib/auth.ts              single admin, D1 sessions, pending logins
src/lib/totp.ts              TOTP, recovery codes, secret encryption
src/lib/crypto.ts            PBKDF2 passwords, tokens
src/lib/ratelimit.ts         login, code and contact attempt lockout
src/lib/turnstile.ts         env gated Cloudflare Turnstile checks
src/lib/socials.ts           social platforms, kinds and icons
src/lib/legal.ts             starter privacy and terms text
src/lib/seed.ts              demo content, clear and reseed
src/lib/settings.ts          dashboard-editable site copy
src/lib/images.ts            upload checks, transformation URLs
src/lib/validation.ts        payload validation
src/lib/site.ts              server-side page data via the Hono app
src/components/              icons, empty states, book covers
src/layouts/                 public, auth and dashboard shells
src/scripts/                 dashboard editor, API helpers, dialogs
migrations/                  same schema, for explicit migrations
tests/                       vitest suite with in-memory D1 and R2 fakes
```

Security notes: passwords are PBKDF2-HMAC-SHA256 with a per-user salt;
session and pending-login tokens are stored only as SHA-256 hashes; the
session cookie is httpOnly, SameSite=Lax and Secure on HTTPS; password,
TOTP code and contact form attempts are rate limited; the contact form
also has a honeypot and spam checks, with optional Turnstile on top;
TOTP codes cannot be replayed;
recovery codes are hashed and single-use; setup is gated by a secret
token and closes after first use; uploads are type-checked by magic
bytes and capped at 10 MB; uploaded SVG is served with a sandbox content
security policy. There is no email recovery; see "Locked out".

## Upgrading

The Cloudflare adapter is pinned to 14.x on purpose. Adapter 15 (December
2026) dropped `wrangler.toml` in favour of Cloudflare's new `cf` CLI and
`cloudflare.config.ts`. This project keeps the Wrangler workflow for now:
`wrangler.toml`, `wrangler d1 migrations`, dashboard repo import. When you
do upgrade, run `npx cf migrate` to generate `cloudflare.config.ts` from
`wrangler.toml`, and expect build output to move to `.cloudflare/output/`.

## Licence

MIT, copyright Vishesh Raghuvanshi. Fork it, change it, ship your own
corner of the internet.
