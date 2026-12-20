# API contract

All endpoints are JSON. The Hono app lives in `src/server/app.ts` and is
mounted by Astro at `/api/*` (see `src/pages/api/[...path].ts`). Images are
served separately from `/media/<key>`.

Errors always look like this:

```json
{ "error": { "code": "validation", "message": "Some fields are invalid.", "details": ["title is required."] } }
```

`details` is only present for validation errors.

## Public endpoints

No auth. Safe to call from server-rendered pages or the browser.

| Method | Path | Returns |
| --- | --- | --- |
| GET | `/api/health` | `{ ok: true, service }` |
| GET | `/api/settings` | `{ settings, turnstile }`, every dashboard-editable word on the site plus the public Turnstile widget config |
| POST | `/api/contact` | Store a contact form message in the dashboard inbox. See below |
| GET | `/api/home` | `{ settings, stats, life_items, books, drawings, milestones }` in one call |
| GET | `/api/stats` | `{ stats }` |
| GET | `/api/life-items?horizon=&status=` | `{ items }`, filters optional |
| GET | `/api/books?status=&favourite=1` | `{ items }`, filters optional |
| GET | `/api/drawings` | `{ items }`, newest first |
| GET | `/api/milestones` | `{ items }`, newest first |
| GET | `/api/life-items/<id>` | `{ item }`, or 404. Powers `/life-list/<id>` |
| GET | `/api/books/<id>` | `{ item }`, or 404. Powers `/bookshelf/<id>` |
| GET | `/api/drawings/<id>` | `{ item }`, or 404 |
| GET | `/api/milestones/<id>` | `{ item }`, or 404. Powers `/milestones/<id>` |
| GET | `/media/<key>` | The image from R2, immutable cache headers |

### Settings object

```json
{
  "site_title": "Sample Person, somewhere on the internet",
  "display_name": "Sample Person",
  "tagline": "I don't know what's going on either.",
  "bio": "...",
  "footer_text": "...",
  "birthdate": "",
  "now_reading": "...",
  "now_drawing": "...",
  "now_learning": "...",
  "now_obsession": "...",
  "social_links": [{ "label": "Sample GitHub", "url": "https://github.com/", "kind": "github" }],
  "contact_email": "hello@example.com",
  "contact_intro": "Sample contact intro...",
  "contact_form_enabled": true,
  "privacy_text": "Starter privacy text...",
  "terms_text": "Starter terms text...",
  "avatar_image_key": "",
  "avatar_image_alt": "",
  "hero_image_key": "",
  "hero_image_alt": "",
  "now_image_key": "",
  "now_image_alt": "",
  "demo_mode": true
}
```

`birthdate` is `YYYY-MM-DD` or empty; it powers the life-in-weeks view.
It is public when set, because that view needs it. Leave it empty to hide it.
`demo_mode` is true while untouched sample content is showing, so the
frontend can show a "demo content" banner and nudge the owner.
`social_links` entries carry a `kind` (`instagram`, `github`, `x`,
`linkedin`, `youtube`, `email`, `website`, `custom`) that picks the
icon; links saved before kinds existed are recognised from label or
URL. Only links with both label and URL render. `contact_email` is the
owner address shown on the contact and legal pages (an email social
link is the fallback). `privacy_text` and `terms_text` are the editable
legal pages; `{{display_name}}`, `{{site_title}}` and
`{{contact_email}}` placeholders are filled at render time. The seeded
legal text is a starter, not legal advice.

### Turnstile object

Returned by `GET /api/settings` and `GET /api/admin/overview`. The
secret key is never exposed.

```json
{ "state": "off | on | incomplete", "enabled": false, "site_key": null }
```

`on` means both `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set
and forms must send a verified `turnstile_token`. `off` means neither
is set and honeypot plus rate limiting protect the forms. `incomplete`
means exactly one is set: forms fail closed with 503
`captcha_misconfigured` until it is fixed.

### Contact form

`POST /api/contact` with JSON
`{ name, email, subject?, message, website, form_started_at, turnstile_token? }`.
`website` is a honeypot: people leave it empty, and any value is
rejected as spam. `form_started_at` is the millisecond timestamp of
when the form was rendered; submissions under 2 seconds or over
2 hours old are rejected as spam. Messages with more than 3 links are
rejected the same way, with one generic `spam_check` error so bots
learn nothing. Validation: name 2 to 100 characters with no link,
valid email, subject at most 160, message 10 to 5000. Rate limited to
5 attempts per connection per hour (accepted and spam attempts both
count; only a SHA-256 hash of the IP is stored), then 429 with
`Retry-After`. When Turnstile is on, the token is verified with
Cloudflare siteverify before storing; failed or missing tokens get 403
`captcha_failed` and nothing is stored. When the owner switches the
form off in Settings, submissions get 403 `contact_disabled`. Success
is 201 `{ ok: true, message }`; no email is sent.

### Stats object

```json
{
  "books_finished_this_year": 2,
  "books_finished_total": 2,
  "books_reading": 1,
  "books_total": 4,
  "dreams_done": 1,
  "dreams_total": 6,
  "dreams_in_progress": 2,
  "drawings_count": 3,
  "milestones_count": 3,
  "demo_mode": true
}
```

### Content objects

Life item:

```json
{
  "id": "uuid",
  "title": "Sample dream: run a 10k without stopping",
  "horizon": "this_year | next_years | lifetime",
  "status": "dreaming | in_progress | done",
  "next_rung": "Three runs this week, easy pace",
  "ladder": [{ "label": "Run 2k without walking", "done": true }],
  "target_date": "2026-12-31",
  "done_date": null,
  "proof_note": "",
  "plan_notes": "",
  "cover_image_key": null,
  "cover_image_url": null,
  "cover_image_alt": "",
  "proof_image_key": null,
  "proof_image_url": null,
  "proof_image_alt": "",
  "sort_order": 0,
  "is_demo": true,
  "created_at": "2026-12-20T05:13:38.406Z",
  "updated_at": "2026-12-20T05:13:38.406Z"
}
```

Book: `id, title, author, status (reading|finished|want),
progress_percent (0 to 100), rating (1 to 5 or null), note, favourite
(boolean), started_at, finished_at, cover_image_key, cover_image_url,
cover_image_alt,
sort_order, is_demo, created_at, updated_at`. Dates are `YYYY-MM-DD` or null.

Drawing: `id, title, note, image_key, image_url, image_alt, drawn_date, sort_order,
is_demo, created_at, updated_at`.

Milestone: `id, title, note, date (YYYY-MM-DD), category, image_key,
image_url, image_alt, sort_order, is_demo, created_at, updated_at`.

Contact message: `id, name, email, subject, message,
status (unread|read|archived), is_demo, created_at, updated_at`. The
seeded dummy message has `is_demo: true` and clear-demo removes it;
real messages are never touched by demo controls.

Images are optional everywhere. A life item may carry a cover or
inspiration image (`cover_image_key`) and a proof photo
(`proof_image_key`); milestones, books and drawings carry one image
each; settings carry avatar, hero and Now page images, the logo
choice (`logo_preset`: `initial-square`, `initial-circle`, `asterisk`,
`wordmark` or `upload`, plus `logo_image_key` and `logo_text`), and
the per-chapter annotation asides (`aside_home`, `aside_now`,
`aside_life`, `aside_books`, `aside_sketch`, `aside_milestones`,
`aside_stats`, `aside_contact`). Every image
has an editable alt text field beside it (`*_image_alt` or
`image_alt`, at most 300 characters, empty means decorative or a
title fallback). Items without images render with no placeholder.

`*_image_url` is the ready-to-use `/media/<key>` path, or null. For resized
variants use the `imageUrl()` helper in `src/lib/images.ts`, which builds
`/cdn-cgi/image/width=800,quality=82,format=auto/media/<key>` and falls back
to the original on localhost, workers.dev, or when `IMAGE_TRANSFORMS` is off.

## Auth endpoints

Session cookie: `session`, httpOnly, SameSite=Lax, Secure on HTTPS,
30 days. Only a SHA-256 hash of the token is stored, in D1.

There is no email password reset. Account recovery is TOTP recovery
codes, or the manual D1 reset in README "Locked out". The old
`/api/auth/forgot-password` and `/api/auth/reset-password` endpoints
do not exist and return 404.

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| GET | `/api/auth/status` | | `{ setup_required, authenticated, admin, totp_pending }`. `totp_pending` means the password passed and a code is still owed; it is never a session. |
| POST | `/api/auth/setup` | `{ setupToken, email, password }` | First run only. Needs the `SETUP_TOKEN` secret. Creates the admin, seeds demo content, logs you in. Returns `seeded_demo`, `demo_counts`, `next_steps`. 409 once setup is done, 403 on a wrong token, 503 if the secret is missing. |
| POST | `/api/auth/login` | `{ email, password, turnstile_token? }` | When Turnstile is configured the token is verified before the password is checked; failures get 403 `captcha_failed` and do not count toward the login lockout. Rate limited: 5 failures per email and IP in 15 minutes locks login with 429 and a `Retry-After` header. When TOTP is enabled, a correct password returns `{ ok: true, totp_required: true }` and sets a `pending_login` cookie (httpOnly, 5 minutes). No session is created yet. Otherwise returns `totp_required: false` and the session cookie. |
| POST | `/api/auth/login/totp` | `{ code }` | Second login step, using the `pending_login` cookie. `code` is a 6 digit authenticator code or a recovery code. Wrong codes count toward the login rate limit, and 5 wrong codes destroy the pending login. Accepted TOTP codes cannot be replayed. On success the pending login is deleted and the session cookie is set; the response includes `recovery_code_used` and `recovery_codes_remaining`. |
| POST | `/api/auth/login/cancel` | `{}` | Abandons a pending login and clears its cookie. |
| POST | `/api/auth/logout` | `{}` | Revokes the session and any pending login. |
| GET | `/api/auth/me` | | `{ admin: { email }, expires_at }` or 401. A pending login alone gets 401 here. |

Passwords must be 10 to 200 characters. They are hashed with
PBKDF2-HMAC-SHA256, 210000 iterations, per-user salt; salt and iteration
count are stored with the hash.

TOTP is standard RFC 6238: 30 second window, 6 digits, HMAC-SHA1, one
step of drift accepted either way. The secret is stored in D1, plain
base32 by default, or AES-GCM encrypted when the optional
`TOTP_SECRET_KEY` secret was set before enrolment. Recovery codes
(10 at enrolment) are shown once, stored only as SHA-256 hashes, and
each works once.

## Admin endpoints

All require the session cookie; unauthenticated calls get 401.
State-changing calls must be same-origin JSON (upload is multipart).

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| GET | `/api/admin/overview` | | `{ admin, settings, stats, demo, inbox, turnstile, security }` for the dashboard home. `inbox` is `{ unread, read, archived, total }` |
| GET | `/api/admin/inbox?status=` | | `{ items, counts }`, newest first. `status` is `unread`, `read`, `archived` or `all`; omitted means everything not archived |
| GET | `/api/admin/inbox/<id>` | | `{ item }`, or 404 |
| PATCH | `/api/admin/inbox/<id>` | `{ status }` | `unread`, `read` or `archived`. Returns `{ item, counts }` |
| DELETE | `/api/admin/inbox/<id>` | | `{ ok: true, counts }`, 404 if missing |
| PUT | `/api/admin/settings` | Any subset of settings fields | Partial update. Unknown keys are rejected. Editing a setting marks it as yours, so clear-demo will not wipe it. |
| POST | `/api/admin/change-password` | `{ currentPassword, newPassword }` | Revokes other sessions, keeps this one fresh. |
| GET | `/api/admin/security` | | `{ security: { totp_enabled, totp_pending, totp_enabled_at, recovery_codes_remaining, secret_encrypted } }` |
| POST | `/api/admin/totp/enrol` | `{ password }` | Starts enrolment. Returns `{ secret, secret_formatted, otpauth_url, issuer, account }` for QR or manual entry. The pending secret changes nothing until confirmed. 409 if TOTP is already on. |
| POST | `/api/admin/totp/confirm` | `{ code }` | Verifies a 6 digit code against the pending secret, enables TOTP, and returns `recovery_codes` (10, shown once; only hashes are stored) plus fresh `security`. |
| POST | `/api/admin/totp/recovery-codes` | `{ password, code }` | Regenerates recovery codes. `code` is a current authenticator or recovery code. Old codes stop working at once. Returns the new `recovery_codes`, shown once. |
| POST | `/api/admin/totp/disable` | `{ password, code }` | Turns TOTP off. Needs the password plus a current authenticator or recovery code. Deletes recovery codes and revokes other sessions. |
| POST | `/api/admin/upload` | multipart: `file`, optional `folder` | Images only (JPEG, PNG, WebP, GIF, AVIF, SVG), max 10 MB, magic bytes checked. `folder` is one of `drawings, books, proof, milestones, site, misc`. Returns `{ key, url, content_type, size }` with 201. Put the `key` on the content item. |
| POST | `/api/admin/media/delete` | `{ key }` | Deletes an object from R2. |
| GET | `/api/admin/demo` | | `{ demo: { life_items, books, drawings, milestones, contact_messages, demo_mode } }` counts of remaining demo rows, including the dummy inbox message |
| POST | `/api/admin/demo/clear` | `{ "confirm": "CLEAR DEMO" }` | One-click clear. Deletes only demo rows and demo images, resets untouched demo settings to defaults, keeps everything the owner created or edited. Returns fresh `demo`, `settings`, `stats`. |
| POST | `/api/admin/demo/reseed` | `{}` or `{ "settings": true }` | Restores demo content if none exists. Demo settings are only restored while still in demo mode, or when `settings: true` is sent, so owner words are never overwritten by accident. |

### CRUD

For each of `life-items`, `books`, `drawings`, `milestones`:

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/admin/<collection>` | Create. Returns `{ item }` with 201. |
| PUT | `/api/admin/<collection>/:id` | Full replace; missing fields get defaults. |
| PATCH | `/api/admin/<collection>/:id` | Partial update; only sent fields change. |
| DELETE | `/api/admin/<collection>/:id` | `{ ok: true }`, 404 if missing. |

Create and update bodies use the content object fields above, minus
`id`, `*_image_url`, `is_demo`, `created_at`, `updated_at`. Validation:
enums are checked, text has length caps, dates must be real `YYYY-MM-DD`
dates, `ladder` accepts strings or `{label, done}` objects (max 50 steps),
`social_links` urls must start with `https://`, `http://` or `mailto:`
(email links must carry a valid address), entries may carry a `kind`,
and empty rows are dropped so empty platforms stay hidden. Settings
also accept `contact_intro`, `contact_email`, `contact_form_enabled`
(boolean), `privacy_text` and `terms_text`.
Creating a life item with `status: "done"` and no `done_date` stamps today.
Creating a finished book fills `progress_percent: 100` and `finished_at`.
Editing a demo row flips `is_demo` to false: it is yours now, and
clear-demo will keep it.

## Environment

Bindings (wrangler.toml): `DB` (D1), `MEDIA` (R2), `ASSETS` (static assets).

| Variable | Secret | Purpose |
| --- | --- | --- |
| `SETUP_TOKEN` | yes | Gates first-run setup. Delete after setup. Set a fresh one to re-run setup after a manual admin reset (README "Locked out"). |
| `TOTP_SECRET_KEY` | yes | Optional. When set before TOTP enrolment, the TOTP secret stored in D1 is AES-GCM encrypted with a key derived from it. Set once and keep it; changing or removing it after enrolment stops authenticator codes verifying, while recovery codes still work. Without it the secret is stored as plain base32 in D1. |
| `IMAGE_TRANSFORMS` | no | `on` enables `/cdn-cgi/image/` URLs in the helper. |
| `TURNSTILE_SITE_KEY` | no | Public Cloudflare Turnstile site key. With the secret below, the contact form and login require a verified token. Neither set means honeypot plus rate limiting only. Exactly one set fails closed. |
| `TURNSTILE_SECRET_KEY` | yes | Turnstile secret for server side siteverify. Never exposed to the browser. |

No email service is used. There are no Resend or mail variables.
