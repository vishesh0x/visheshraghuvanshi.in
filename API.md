# API contract

All endpoints use JSON.
The Hono application is in `src/server/app.ts`.
Astro mounts the application at `/api/*`.
The mount file is `src/pages/api/[...path].ts`.
Images use the separate `/media/<key>` route.

Errors use this form:

```json
{ "error": { "code": "validation", "message": "Some fields are invalid.", "details": ["title is required."] } }
```

Only validation errors contain `details`.

## Public endpoints

Public endpoints need no authentication.
Server pages can call these endpoints.
Browser code can also call these endpoints.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/health` | `{ ok: true, service }` |
| GET | `/api/settings` | `{ settings, turnstile }` |
| POST | `/api/contact` | Stored contact message |
| GET | `/api/home` | Settings and home content |
| GET | `/api/stats` | `{ stats }` |
| GET | `/api/life-items?horizon=&status=` | `{ items }` |
| GET | `/api/books?status=&favourite=1` | `{ items }` |
| GET | `/api/drawings` | `{ items }`, newest first |
| GET | `/api/milestones` | `{ items }`, newest first |
| GET | `/api/life-items/<id>` | `{ item }` or 404 |
| GET | `/api/books/<id>` | `{ item }` or 404 |
| GET | `/api/drawings/<id>` | `{ item }` or 404 |
| GET | `/api/milestones/<id>` | `{ item }` or 404 |
| GET | `/media/<key>` | R2 image with cache headers |

The home result contains `settings`.
The home result also contains `stats`.
The home result also contains `life_items`.
The home result also contains `books`.
The home result also contains `drawings`.
The home result also contains `milestones`.

Life item filters are optional.
Book filters are also optional.
The life item detail endpoint supports `/life-list/<id>`.
The book detail endpoint supports `/bookshelf/<id>`.
The milestone detail endpoint supports `/milestones/<id>`.

### Settings object

```json
{
  "site_title": "Example Person",
  "display_name": "Example Person",
  "tagline": "A short example tagline.",
  "hero_suffix": "Example suffix.",
  "location": "Example City",
  "time_zone": "Europe/London",
  "bio": "Example biography text.",
  "footer_text": "Example footer text.",
  "birthdate": "",
  "now_reading": "Example reading text.",
  "now_drawing": "Example drawing text.",
  "now_learning": "Example learning text.",
  "now_obsession": "Example interest text.",
  "social_links": [
    {
      "label": "Example GitHub",
      "url": "https://github.com/",
      "kind": "github"
    }
  ],
  "contact_email": "hello@example.com",
  "contact_intro": "Example contact introduction.",
  "contact_form_enabled": true,
  "privacy_text": "Example privacy text.",
  "terms_text": "Example terms text.",
  "avatar_image_key": "",
  "avatar_image_alt": "",
  "hero_image_key": "",
  "hero_image_alt": "",
  "now_image_key": "",
  "now_image_alt": "",
  "logo_preset": "initial-square",
  "logo_image_key": "",
  "logo_text": "",
  "aside_home": "Example home note.",
  "aside_now": "Example Now note.",
  "aside_life": "Example life list note.",
  "aside_books": "Example bookshelf note.",
  "aside_sketch": "Example sketchbook note.",
  "aside_milestones": "Example milestones note.",
  "aside_stats": "Example statistics note.",
  "aside_contact": "Example contact note.",
  "demo_mode": true
}
```

The `hero_suffix` value follows the display name.
The value appears in the main heading.
The `location` value names the owner location.
The `time_zone` value uses an IANA name.
For example, `Europe/London` is an IANA name.
The clock shows only if the owner sets a location and a time zone.

An empty location hides the clock.
An empty time zone also hides the clock.

The `birthdate` value uses `YYYY-MM-DD`.
An empty value is also valid.
The value controls the life-in-weeks view.
Public routes give only the year and the month, as `YYYY-MM`.
Admin routes give the full date.
Use an empty value to hide the birthdate.

The `demo_mode` value is `true` with sample content.
The sample content must remain unchanged.
The interface can then show a demo notice.
The notice can prompt the owner to edit content.

Each social link has a `kind` value.
Valid values include `instagram` and `github`.
Valid values also include `x` and `linkedin`.
Valid values also include `youtube` and `email`.
Valid values also include `website` and `custom`.
The kind selects the social icon.

Old links can have no kind value.
The system then reads the label.
The system also reads the URL.
Only complete links appear on the site.
A complete link has a label and URL.

The `contact_email` value is the owner address.
The contact page shows that address.
Legal pages also show that address.
An email social link is the alternative source.

The `privacy_text` value is editable.
The `terms_text` value is also editable.
The system inserts `{{display_name}}` at render time.
The system also inserts `{{site_title}}`.
The system also inserts `{{contact_email}}`.
The starter legal text is not legal advice.

### Turnstile object

`GET /api/settings` returns the Turnstile object.
`GET /api/admin/overview` also returns that object.
The object never contains the secret key.

```json
{ "state": "off | on | incomplete", "enabled": false, "site_key": null }
```

The `on` state means both keys exist.
Forms must then send `turnstile_token`.
The API must verify that token.
The `off` state means neither key exists.
The honeypot then protects the forms.
Rate limits also protect the forms.

The `incomplete` state means 1 key exists.
Forms then return status 503.
The error code is `captcha_misconfigured`.
That state continues until the owner fixes the keys.

### Contact form

Send `POST /api/contact` with JSON data.
The body contains `name` and `email`.
The body can contain `subject`.
The body contains `message` and `website`.
The body also contains `form_token`.
The body can contain `turnstile_token`.

The `website` field is a honeypot.
A person leaves that field empty.
The API rejects any value as spam.
The `form_token` value has a server signature.
The token records the form render time.
A missing token fails the spam check.
A forged token also fails the spam check.
The API rejects submissions under 2 seconds.

The API also rejects submissions over 2 hours.
The API rejects messages with over 3 links.
All spam rejections use `spam_check`.
That general error gives bots no detail.

The name needs 2 to 100 characters.
The name must contain no link.
The email must be a valid address.
The subject allows 160 characters maximum.
The message needs 10 to 5000 characters.

The limit is 5 attempts each hour.
The limit applies to each connection.
The same limit applies to each email address.
A global limit allows 30 attempts each hour.
Each attempt counts before validation.
Validation failures count toward the limit.
Spam attempts also count toward the limit.
Only a SHA-256 hash identifies the IP address.
Later attempts return status 429.

The response contains a `Retry-After` header.

Turnstile verification occurs before message storage.
Cloudflare siteverify verifies the token.
A failed token returns status 403.
A missing token also returns status 403.
The error code is `captcha_failed`.
The API stores no message after that error.

The owner can disable the contact form.
Submissions then return status 403.
The error code is `contact_disabled`.
Success returns status 201.
The success body is `{ ok: true, message }`.
The API sends no email.

### Statistics object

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

A life item uses this form:

```json
{
  "id": "uuid",
  "title": "Example life item",
  "horizon": "this_year | next_years | lifetime",
  "status": "dreaming | in_progress | done",
  "next_rung": "Example next step",
  "ladder": [{ "label": "Example ladder step", "done": true }],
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

A book contains `id` and `title`.
A book also contains `author` and `status`.
Valid book states are `reading` and `finished`.
The other valid state is `want`.
A book contains `progress_percent`.
That value ranges from 0 to 100.

A book contains `rating`.
That value ranges from 1 to 5.
A null rating is also valid.
A book also contains `note` and `favourite`.
The `favourite` value is boolean.
A book also contains `started_at`.

A book also contains `finished_at`.
A book also contains cover image fields.
Those fields are `cover_image_key` and `cover_image_url`.
The alternative text field is `cover_image_alt`.
A book also contains `sort_order` and `is_demo`.
A book also contains `created_at` and `updated_at`.

Book dates use `YYYY-MM-DD` or null.

A drawing contains `id` and `title`.
A drawing also contains `note`.
A drawing also contains `image_key` and `image_url`.
A drawing also contains `image_alt`.
A drawing also contains `drawn_date`.
A drawing also contains `sort_order` and `is_demo`.

A drawing also contains `created_at` and `updated_at`.

A milestone contains `id` and `title`.
A milestone also contains `note` and `date`.
The date uses `YYYY-MM-DD`.
A milestone also contains `category`.
A milestone also contains `image_key` and `image_url`.
A milestone also contains `image_alt`.

A milestone also contains `sort_order` and `is_demo`.
A milestone also contains `created_at` and `updated_at`.

A contact message contains `id` and `name`.
A contact message also contains `email`.
A contact message also contains `subject`.
A contact message also contains `message`.
A contact message also contains `status`.
Valid states are `unread` and `read`.

The other valid state is `archived`.
A contact message also contains `is_demo`.
A contact message also contains `created_at`.
A contact message also contains `updated_at`.
The sample message has `is_demo: true`.
Clear demo data deletes that message.

Demo controls never delete real messages.

Images are optional in all sections.
A life item can have a cover image.
The field name is `cover_image_key`.
A life item can have an inspiration image.
That image also uses `cover_image_key`.
A life item can have a proof photo.

The field name is `proof_image_key`.
Milestones, books, and drawings have 1 image each.
Settings have avatar and hero images.
Settings also have a Now page image.

Settings contain the logo choice.
The `logo_preset` field stores that choice.
Valid values include `initial-square`.
Valid values also include `initial-circle`.
Valid values also include `asterisk`.
Valid values also include `wordmark` and `upload`.

Settings also contain `logo_image_key`.
Settings also contain `logo_text`.

Settings contain 1 aside for each chapter.
The fields are `aside_home` and `aside_now`.
The fields also include `aside_life`.
The fields also include `aside_books`.
The fields also include `aside_sketch`.
The fields also include `aside_milestones`.

The fields also include `aside_stats`.
The fields also include `aside_contact`.

Each image has alternative text.
The field pattern is `*_image_alt`.
Drawings and milestones use `image_alt`.
Alternative text allows 300 characters maximum.
Empty text means a decorative image.
Empty text can also mean a title alternative.

Items without images show no placeholder.

Each `*_image_url` value is a `/media/<key>` path.
A null value means no image exists.
Use `imageUrl()` for resized image variants.
That helper is in `src/lib/images.ts`.
The helper creates a `/cdn-cgi/image/` URL.
An example width value is `width=800`.

An example quality value is `quality=82`.
The helper also uses `format=auto`.
The helper returns the original on localhost.
The helper also returns the original on workers.dev.
The helper also returns the original without transformations.
Set `IMAGE_TRANSFORMS` to `off` for originals.

## Authentication endpoints

The session cookie name is `__Host-session` on HTTPS.
Local HTTP development uses the name `session`.
The cookie ends after 7 idle days.
The cookie also ends after 30 days.
The cookie uses httpOnly.
The cookie uses SameSite=Lax.
The cookie uses Secure on HTTPS.
The cookie lasts 30 days.
D1 stores only a SHA-256 token hash.

The site has no email password reset.
Use TOTP recovery codes for recovery.
Or use the manual D1 reset.
The README account recovery section gives that procedure.
The old forgot-password endpoint does not exist.
That endpoint returns status 404.

The old reset-password endpoint also returns 404.

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| GET | `/api/auth/status` | None | Setup and login state |
| POST | `/api/auth/setup` | Setup data | First setup only |
| POST | `/api/auth/login` | Login data | Password step |
| POST | `/api/auth/login/totp` | `{ code }` | Code step |
| POST | `/api/auth/login/cancel` | `{}` | Cancel pending login |
| POST | `/api/auth/logout` | `{}` | End the session |
| GET | `/api/auth/me` | None | Admin data or 401 |

`GET /api/auth/status` returns `setup_required`.
The result also contains `authenticated`.
The result also contains `admin`.
The result also contains `totp_pending`.
A true `totp_pending` value needs a code.
The password step is already complete.

A pending login is not a session.

`POST /api/auth/setup` needs `setupToken`.
The body also needs `email` and `password`.
The `SETUP_TOKEN` secret must exist.
The secret needs 32 characters or more.
Setup guesses have an atomic rate limit.
The endpoint creates the admin account.
The endpoint also creates demo content.
The endpoint then starts a session.

The result contains `seeded_demo`.
The result also contains `demo_counts`.
The result also contains `next_steps`.
A repeated setup returns status 409.
A wrong token returns status 403.
A missing secret returns status 503.

`POST /api/auth/login` needs `email`.
The body also needs `password`.
The body can contain `turnstile_token`.
Turnstile verification occurs before password checks.
A captcha failure returns status 403.
The error code is `captcha_failed`.

Captcha failures do not count toward lockout.
The limit is 5 failures in 15 minutes.
The limit applies to each email and IP pair.
A global limit allows 10 failures in 15 minutes.
The global limit applies to the account.
IP rotation gives no new global budget.
Each attempt counts before password verification.
Later attempts return status 429.
The response contains a `Retry-After` header.

TOTP changes the login result.
A correct password returns `totp_required: true`.
The response also contains `ok: true`.
The response sets a `__Host-pending_login` cookie on HTTPS.
That cookie uses httpOnly.
That cookie lasts 5 minutes.

No session exists at that stage.
Without TOTP, the result has `totp_required: false`.
The response then sets the session cookie.

`POST /api/auth/login/totp` needs `code`.
The request uses the `__Host-pending_login` cookie on HTTPS.
The code can be a 6-digit authenticator code.
The code can also be a recovery code.
Wrong codes count toward the login limit.
Parallel guesses test 5 codes at most.
5 wrong codes delete the pending login.

Accepted TOTP codes cannot repeat.
Success deletes the pending login.
Success also sets the session cookie.
The result contains `recovery_code_used`.
The result also contains `recovery_codes_remaining`.

`POST /api/auth/login/cancel` cancels a pending login.
The response clears the pending login cookie.
`POST /api/auth/logout` ends the session.
That endpoint also cancels a pending login.
`GET /api/auth/me` returns the admin email.
The result also contains `expires_at`.

An unauthenticated request returns status 401.
A pending login alone also returns 401.

Passwords need 10 to 200 characters.
PBKDF2-HMAC-SHA256 hashes each password.
The hash uses 600000 iterations in total.
Workers allows 100000 iterations in 1 call.
The code chains calls to reach the total.
An old record gets a new hash after login.
Each password has a separate salt.
D1 stores the salt with the hash.
D1 also stores the iteration count.

TOTP uses RFC 6238.
Each code uses a 30-second window.
Each code has 6 digits.
TOTP uses HMAC-SHA1.
The system accepts 1 step of drift.
Drift is valid in both directions.

D1 stores the TOTP secret in encrypted form.
`TOTP_SECRET_KEY` enables AES-GCM encryption.
The key needs 32 characters or more.
Enrollment fails without a correct key.
Set that secret before TOTP enrollment.
An old plain secret gets encryption after login.
Enrollment creates 10 recovery codes.
The site shows those codes once.

D1 stores only SHA-256 recovery code hashes.
Each recovery code works once.

## Admin endpoints

Admin endpoints need the session cookie.
Unauthenticated requests return status 401.
State changes need JSON data.
Upload requests use multipart data.
The API checks the Origin header if present.
A different origin returns status 403.
SameSite cookies give the main CSRF control.
Body limits apply before parsing.
Contact allows 32 KB.
Settings allows 128 KB for legal text.
Other JSON routes allow 64 KB.
Upload allows 11 MB in total.
A large body returns status 413.
Security headers apply to each response.
Admin and auth responses use no-store cache control.
Public read responses use a 60 second cache value.

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| GET | `/api/admin/overview` | None | Dashboard overview data |
| GET | `/api/admin/inbox?status=` | None | Inbox messages and counts |
| GET | `/api/admin/inbox/<id>` | None | 1 message or 404 |
| PATCH | `/api/admin/inbox/<id>` | `{ status }` | Change message state |
| DELETE | `/api/admin/inbox/<id>` | None | Delete 1 message |
| PUT | `/api/admin/settings` | Settings subset | Partial settings update |
| POST | `/api/admin/change-password` | Password data | Change the password |
| GET | `/api/admin/security` | None | Security state |
| POST | `/api/admin/totp/enrol` | `{ password }` | Start TOTP enrollment |
| POST | `/api/admin/totp/confirm` | Password and code | Confirm TOTP enrollment |
| POST | `/api/admin/totp/recovery-codes` | Password and code | Replace recovery codes |
| POST | `/api/admin/totp/disable` | Password and code | Disable TOTP |
| POST | `/api/admin/upload` | Multipart file data | Upload 1 image |
| POST | `/api/admin/media/delete` | `{ key }` | Delete 1 R2 object. Gives 409 `media_in_use` if a page uses the image |
| GET | `/api/admin/media/unused` | none | List R2 files that no page uses. Uploads from the last hour do not count |
| POST | `/api/admin/media/delete-unused` | `{ confirm: "DELETE UNUSED", keys }` | Delete up to 1000 unused files. The server checks each key again |
| GET | `/api/admin/demo` | None | Demo row counts |
| POST | `/api/admin/demo/clear` | Confirmation data | Delete demo data |
| POST | `/api/admin/demo/reseed` | Reseed options | Restore demo data |

The overview result contains `admin`.
The result also contains `settings` and `stats`.
The result also contains `demo` and `inbox`.
The result also contains `turnstile`.
The result also contains `security`.
The inbox object contains `unread` and `read`.

The inbox object also contains `archived`.
The inbox object also contains `total`.

The inbox list returns `items` and `counts`.
Messages appear newest first.
The `status` value can be `unread`.
The value can also be `read`.
The value can also be `archived`.
The value can also be `all`.

No value means all non-archived messages.
A message update returns `item` and `counts`.
A message deletion returns `ok: true`.
That result also contains `counts`.
A missing message returns status 404.

Settings updates accept any settings subset.
The API rejects unknown settings keys.
An edited setting becomes owner data.
Clear demo data does not delete owner data.
Settings include `location` and `time_zone`.
Settings also include `hero_suffix`.

The clock shows only if the owner sets a location and a time zone.

A password change needs `currentPassword`.
The body also needs `newPassword`.
That action ends other sessions.
That action also ends pending logins.
The current session gets a fresh token.
Security actions share 1 attempt limit.
The limit is 5 failures in 15 minutes for 1 IP.
A global limit allows 10 failures in 15 minutes.

The security result contains `totp_enabled`.
The result also contains `totp_pending`.
The result also contains `totp_enabled_at`.
The result also contains `recovery_codes_remaining`.
The result also contains `secret_encrypted`.

TOTP enrollment needs the current password.
The result contains `secret`.
The result also contains `secret_formatted`.
The result also contains `otpauth_url`.
The result also contains `issuer` and `account`.
Use the URL for a QR code.

Or enter the secret manually.
The pending secret changes nothing before confirmation.
Enrollment returns status 409 with TOTP active.

TOTP confirmation needs the current password.
Confirmation also needs a 6-digit code.
The code must match the pending secret.
A pending secret expires after 10 minutes.
Success enables TOTP.
Success returns 10 `recovery_codes`.
The site shows those codes once.
D1 stores only recovery code hashes.

Success also returns fresh `security` data.
Success ends other sessions and pending logins.
The current session gets a fresh token.

Recovery code replacement needs the password.
That action also needs a current code.
The code can be an authenticator code.
The code can also be a recovery code.
Old recovery codes stop immediately.
The result contains new `recovery_codes`.
Success ends other sessions and pending logins.
The current session gets a fresh token.

The site shows those codes once.

TOTP disable needs the password.
That action also needs a current code.
The code can be an authenticator code.
The code can also be a recovery code.
Success deletes all recovery codes.
Success also ends other sessions.
Success also ends pending logins.
The current session gets a fresh token.

Upload data contains a `file` field.
Upload data can contain a `folder` field.
Valid image types include JPEG and PNG.
Valid types also include WebP and GIF.
Valid types also include AVIF and SVG.
The maximum file size is 10 MB.

The API checks file magic bytes.
The API removes EXIF data from JPEG files.
The API also removes EXIF data from PNG files.
The API also removes EXIF data from WebP files.
The stored type uses the normalized allowlist value.
Only upload folders and demo images are public.
Keep private files out of the media bucket.
Valid folders include `drawings` and `books`.
Valid folders also include `proof`.
Valid folders also include `milestones`.
Valid folders also include `site` and `misc`.
Success returns status 201.

The result contains `key` and `url`.
The result also contains `content_type`.
The result also contains `size`.
Put the returned `key` on the content item.

Media deletion needs the object `key`.
That action deletes the R2 object.

The demo result contains `life_items`.
The result also contains `books`.
The result also contains `drawings`.
The result also contains `milestones`.
The result also contains `contact_messages`.
The result also contains `demo_mode`.

Counts include the sample inbox message.

Demo clear needs `{ "confirm": "CLEAR DEMO" }`.
That action deletes only demo rows.
That action also deletes demo images.
That action resets unchanged demo settings.
Default values replace those settings.
Owner content remains unchanged.

Owner edits also remain unchanged.
The result contains fresh `demo` data.
The result also contains `settings` and `stats`.

Demo reseed accepts `{}`.
That action restores missing demo content.
Owner settings stay unchanged then.
Demo settings need an explicit confirmation.
Send `{ "settings": true, "confirm": "REPLACE SETTINGS" }`.
That rule protects owner text.

### Content operations

Use these collections for content operations.
The collections are `life-items` and `books`.
The collections also include `drawings`.
The collections also include `milestones`.

| Method | Path | Result |
| --- | --- | --- |
| POST | `/api/admin/<collection>` | `{ item }` with status 201 |
| PUT | `/api/admin/<collection>/:id` | Complete item replacement |
| PATCH | `/api/admin/<collection>/:id` | Partial item update |
| DELETE | `/api/admin/<collection>/:id` | `{ ok: true }` or 404 |

A PUT request replaces the complete item.
Missing fields receive default values.
A PATCH request changes only sent fields.
A missing item returns status 404.

Create bodies use the content object fields.
Update bodies also use those fields.
Do not send `id` in those bodies.
Do not send `*_image_url` fields.
Do not send `is_demo`.
Do not send `created_at`.

Do not send `updated_at`.

The API checks all enum values.
Text fields have length limits.
Dates must be real calendar dates.
Dates must use `YYYY-MM-DD`.
The `ladder` field accepts text steps.
The field also accepts `{ label, done }` objects.

A ladder allows 50 steps maximum.

Social link URLs need a valid scheme.
Valid schemes are `https://` and `http://`.
The `mailto:` scheme is also valid.
Email links need a valid email address.
Each entry can contain a `kind` value.
The API deletes empty social link rows.

Empty platforms therefore do not show.

Settings accept `contact_intro`.
Settings also accept `contact_email`.
Settings also accept `contact_form_enabled`.
That value must be boolean.
Settings also accept `privacy_text`.
Settings also accept `terms_text`.

Settings also accept `location`.
Settings also accept `time_zone`.
Settings also accept `hero_suffix`.

A new done life item can lack `done_date`.
The API then uses the current date.
A new finished book receives complete progress.
The `progress_percent` value becomes 100.
The API also sets `finished_at`.
An edited demo row becomes owner data.

The `is_demo` value becomes `false`.
Clear demo data keeps that row.

## Environment

Bindings come from `wrangler.toml`.
The `DB` binding is D1.
The `MEDIA` binding is R2.
The `ASSETS` binding contains static assets.

| Variable | Secret | Purpose |
| --- | --- | --- |
| `SETUP_TOKEN` | Yes | First setup protection |
| `TOTP_SECRET_KEY` | Yes | TOTP secret encryption, 32 characters or more |
| `IMAGE_TRANSFORMS` | No | Image transformation control |
| `TURNSTILE_SITE_KEY` | No | Public Turnstile site key |
| `TURNSTILE_SECRET_KEY` | Yes | Private Turnstile secret key |

Delete `SETUP_TOKEN` after first setup.
Set a new token after a manual admin reset.
The README account recovery section gives that procedure.

Set `TOTP_SECRET_KEY` before TOTP enrollment.
The stored TOTP secret then uses AES-GCM.
A derived key encrypts that secret.
Set the key once and keep the key.
A changed key stops authenticator verification.
A removed key also stops authenticator verification.

Recovery codes still work after that change.
Without the key, enrollment stops with an error.

Set `IMAGE_TRANSFORMS` to `on` for transformation URLs.
The image helper then creates `/cdn-cgi/image/` URLs.

Set both Turnstile keys for form protection.
The contact form then needs a verified token.
The login form also needs a verified token.
Set neither key for honeypot protection only.
Rate limits also protect the forms then.
Set only 1 key for a closed failure state.

Never expose `TURNSTILE_SECRET_KEY` to the browser.
Server siteverify uses that secret.

The site uses no email service.
The site has no email service variables.
