# Personal journal site

This project is a personal journal site.
The site has a life list and a bookshelf.
The site also has a sketchbook and milestones.
The site has a Now section and a contact page.
The dashboard controls all site content.
The dashboard also contains the contact inbox.

Each section has a separate page.
The main pages are `/now` and `/life-list`.
The other pages are `/bookshelf` and `/sketchbook`.
The site also has `/milestones` and `/dashboard`.
The site also has `/contact`, `/privacy`, and `/terms`.

Each life item has a detail page.
Each book also has a detail page.
Each milestone also has a detail page.
Detail pages have breadcrumb links.
Detail pages also have previous and next links.
Detail pages also have Open Graph data.

Images are optional in all sections.
A life item can have a cover image.
A life item can also have a proof photo.
A book can have a cover image.
A milestone can have a photo.
Settings can have avatar and hero images.

Settings can also have a Now page image.
Each image has editable alternative text.
The site shows no placeholder without an image.

1 Cloudflare Worker serves the public site.
The same Worker serves the dashboard.
The same Worker also serves the API.

## Purpose

Fork the repository.
Deploy the fork to Cloudflare.
Complete the first setup.
Edit all content in the dashboard.

No personal content is in the code.
A new site contains sample demo data.
The sample person is fictional.
Replace the sample data with your data.
Then delete the remaining demo data.

MIT. See the [LICENSE](LICENSE) file.

## Technology

- Astro 7 with server rendering
- The Cloudflare adapter for Astro
- A Hono API at `/api/*`
- The API contract in [API.md](API.md)
- Cloudflare D1 for content and settings
- Cloudflare D1 for the admin account
- Cloudflare D1 for login sessions
- Cloudflare R2 for uploaded images
- Images at `/media/<key>`
- Cloudflare image transformations for resized images
- The original image as an automatic alternative
- TOTP two-factor authentication
- Recovery codes for account recovery
- No email service
- A contact inbox in the dashboard
- A honeypot field on the contact form
- Spam checks and rate limits
- Optional Cloudflare Turnstile protection

1 Worker runs the complete site.
The site needs no separate API server.
The site needs no build-time content source.
The site needs no content management account.
The site needs no other third-party account.

## Design

The design is a contemporary magazine on plain white.
The top bar is a plain row with a thin line.
The active link has an orange underline.
On a phone, a bar at the bottom shows the sections.
The home page shows each section as a band in its own colour.
The first band has a map of India if a dream has the states as its steps.
The footer is a dark panel with the name in painted letters.

The clock shows only if the owner sets a location and a time zone.
The owner sets both values in Settings.
The clock does not show without both values.

The design comes from Indian matchbox labels and painted signs.
Each section has 1 flat colour, for example sky blue for books.
The ink is a dark violet.
The dark theme uses deep grounds with bright titles.

Titles use Shrikhand.
All other text uses Anek Latin.
Dates and counts use tabular figures.
Both fonts have an OFL license.
The site serves its own font files.
Icons come from the Tabler set.

The site respects reduced-motion settings.

## Fork and deploy

### 1. Fork the repository

Fork this repository on GitHub.
Clone your fork to your computer.

### 2. Configure the project names

Edit `name` in `wrangler.toml`.
Use a name for your Worker.
Edit `database_name` in `wrangler.toml`.
Use a name for your D1 database.
Edit `bucket_name` in `wrangler.toml`.
Use a name for your R2 bucket.

Edit `routes` in `wrangler.toml`.
Use your domains, or remove `routes`.
A deploy fails with a domain from another account.

Edit `site` in `astro.config.mjs`.
Use your public site address.

The `wrangler.toml` file has no `database_id`.
Wrangler creates the D1 database at first deploy.
This also applies to Cloudflare Workers Builds.
Do not add a false `database_id`.
A false value stops the first deploy.

The `wrangler.toml` file contains a `bucket_name`.
Create that R2 bucket before the first deploy.
Or remove `bucket_name` before the first deploy.
Wrangler then creates and binds a bucket.
After that deploy, add the created bucket name.
A missing named bucket stops the deploy.

The dashboard shows the created database identifier.
Find it under Worker, Settings, and Bindings.
The dashboard also shows the bucket name.
Cloudflare does not write these values to the repository.

You can also create the resources manually.
Use these commands:

```sh
npm install
npx wrangler login
npx wrangler d1 create your-database-name
npx wrangler r2 bucket create your-bucket-name
```

Copy the printed `database_id` value.
Add the value under the D1 binding.
Add `bucket_name` under the R2 binding.
Use the bucket name from the command output.

The application creates tables at first run.
The application also adds new columns automatically.
You do not need a migration step.
The `migrations/` directory contains migration files.
Use `npm run db:migrate:remote` for explicit migrations.

### 3. Set the required secret

Set the setup token secret:

```sh
npx wrangler secret put SETUP_TOKEN
```

Use a random value with 32 characters or more.
The token protects the one-time setup page.
The token stops another person from claiming the site.
Delete the secret after setup.

`SETUP_TOKEN` is the required setup secret.
Turnstile keys are optional in code.
Use Turnstile keys in production.
The Turnstile section gives the exact steps.
A TOTP encryption key is necessary for enrollment.
The key needs 32 characters or more.
Set that key with this command:

```sh
npx wrangler secret put TOTP_SECRET_KEY
```

Set the key before TOTP enrollment.
The application then encrypts the stored TOTP secret.
The two-factor section explains the effect.
The site has no email password reset.
Use recovery codes for account recovery.
Or use the manual database reset.

The account recovery section gives that procedure.

### 4. Deploy the site

Deploy from your computer with this command:

```sh
npm run deploy
```

Or connect the repository in Cloudflare.
Open Workers & Pages in the dashboard.
Select Create.
Select Import a repository.
Workers Builds then builds each push.
Use these exact build settings:

| Setting | Value |
| --- | --- |
| Root directory | `/` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Node version | 22 or later |
| Minimum Node version | `>=22.12.0` |
| Build variable | `NODE_VERSION=22` if necessary |

The build writes client assets to `dist/client`.
The build writes the server entry to `dist/server/entry.mjs`.
The build also writes `.wrangler/deploy/config.json`.
Wrangler uses that file at deploy time.
The file contains the assets directory.
The file also contains the correct bindings.

Always build before a manual deploy.
Do not deploy an old `dist` directory.
Do not deploy a missing `dist` directory.

Bindings come from `wrangler.toml`.
Wrangler creates the D1 database at first deploy.
Create or configure the R2 bucket first.
Then open Worker, Settings, Variables and Secrets.
Add `SETUP_TOKEN` as a secret.
Add it before the first setup.

Add `TURNSTILE_SITE_KEY` as a plain variable.
Add that variable only for Turnstile protection.
Add `TURNSTILE_SECRET_KEY` as a secret.
Add that secret only for Turnstile protection.
The Turnstile widget must allow your domain.
The widget must also allow the preview hostname.

Add the preview hostname only if you use it.
Add `TOTP_SECRET_KEY` as a secret.
Add that secret only before TOTP enrollment.

The deploy attaches the domains in `routes`.
Step 7 gives the domain procedure.

#### Domain shows a placeholder

A domain can show only `Hello world`.
That page is a Cloudflare placeholder Worker.
The placeholder means no real deploy is active.
The Worker existed before the code deploy.
Or the build settings are incorrect.
Correct the build settings first.

Then start a new deploy.
Push a new commit for a new build.
Or retry the latest build in Deployments.
Read the build log after the retry.
The log must show `npm run build`.
The log must then show `wrangler deploy`.

The log must mention the D1 database.
The log must also mention the R2 bucket.
If the log mentions neither resource, check the deploy command.
The command must run Wrangler in this repository.

### 5. Complete the first setup

Open `/setup` on the deployed site.
Enter the setup token.
Enter your email address.
Enter a password.
The site creates the single admin account.
The site also creates the sample demo content.

The site then opens the dashboard.
The setup page gives the next steps.
Those steps include two-factor authentication.
Delete the `SETUP_TOKEN` secret after setup.

### 6. Edit the site in the dashboard

All site content is editable.
Content changes need no code changes.

- Settings contain the site title.
- Settings contain your display name.
- Settings contain the tagline and biography.
- Settings contain the hero suffix.
- The hero suffix follows the name in the main heading.
- Settings contain the location.
- Settings contain the time zone.
- Use an IANA time zone name.
- For example, use `Europe/London`.
- The clock shows only if the owner sets a location and a time zone.
- Settings contain the footer text.
- Settings contain the birthdate.
- The birthdate controls the life-in-weeks view.
- Settings contain the 4 Now entries.
- Settings contain the social links.
- Social links include Instagram and GitHub.
- Social links also include X and LinkedIn.
- Social links also include YouTube and email.
- Social links also include a website.
- Custom social link rows are also available.
- Empty social link rows do not show.
- Settings contain the contact introduction.
- Settings contain the owner contact email.
- Settings contain the contact form switch.
- Settings contain the privacy text.
- Settings contain the terms text.
- Settings contain avatar and hero images.
- Settings contain the Now page image.
- Each settings image has alternative text.

- Settings also contain the logo choice.
- The default logo is a generic mark.
- The default mark uses your initial.
- The initial appears in a rounded square.
- You can select an initial in a circle.
- You can select an asterisk mark.
- You can select a plain wordmark.
- You can enter a letter or short text.
- You can upload a logo image.
- Settings show a live logo preview.
- The logo shows in the navigation bar.
- The logo also shows in the footer.
- The logo also shows in the dashboard.
- The logo becomes the browser tab icon.
- The logo also becomes the social preview image.

- Settings contain the annotation asides.
- Each chapter has 1 italic margin note.
- The chapters run from home to contact.
- Edit each default note as necessary.
- Clear a note to hide that note.

- The inbox contains contact page messages.
- The inbox shows unread counts.
- Mark each message as read or unread.
- Archive or delete each message as necessary.
- Reply with your own mail application.

- The life list groups items by horizon.
- The horizons are this year and next years.
- The final horizon is lifetime.
- Each item has a status.
- Each item can have a next step.
- Each item can have ladder steps.
- Each item can have plan notes.
- Each item can have a target date.
- Each item can have a completion date.
- Each item can have a cover image.
- Each item can have an inspiration image.
- Each item can have a proof note.
- Each item can have a proof photo.
- Each life item image has alternative text.
- Each life item page is `/life-list/<id>`.

- Books have reading and finished states.
- Books also have a want-to-read state.
- Each book can have reading progress.
- Each book can have a rating.
- Each book can have a favourite mark.
- Each book can have notes.
- Each book can have a cover image.
- Each book cover has alternative text.
- Each book page is `/bookshelf/<id>`.

- The sketchbook contains drawings.
- Each drawing has an image.
- Each drawing has alternative text.
- Each drawing has a date.

- Milestones have dates and categories.
- Each milestone can have a note.
- Each milestone can have a photo.
- Each milestone photo has alternative text.
- Each milestone page is `/milestones/<id>`.

Edit the sample entries as necessary.
Or delete the sample entries.
Then select **Clear demo data** in the dashboard.
That action deletes the remaining demo rows.
That action does not delete your entries.
That action does not delete your edits.

The dashboard also has a demo reseed option.
Use that option to restore demo content.

No original owner data is in the code.
Footer social links come from Settings.
A website link also comes from Settings.
Remove all sample data in the dashboard.

### 7. Add a custom domain

Add your domain to `routes` in `wrangler.toml`.
Also add the `www` name.
The Worker sends `www` visitors to the main domain.
Then deploy the Worker again.
The domain DNS must use Cloudflare.
Cloudflare creates the DNS record.

Cloudflare also creates the certificate.

Enable image transformations for resized images.
Open Images and then Transformations in Cloudflare.
Enable transformations for your domain.
The site serves original images before that step.
The workers.dev route stays off in `wrangler.toml`.
Original images still work correctly.

Set `IMAGE_TRANSFORMS = "off"` in `wrangler.toml`.
That setting always serves original images.

## Contact page and inbox

The `/contact` page has a contact form.
The form asks for a name and email.
The form also has an optional subject.
The form also asks for a message.
The page shows your social links.
Each social link has an icon.

The footer shows the same social links.

The site stores submissions in D1.
The table name is `contact_messages`.
Read submissions under **Inbox** in the dashboard.
The navigation shows an unread badge.
The overview also shows an unread badge.
Open a message to read the message.

That action marks the message as read.
Mark the message as unread as necessary.
Archive or delete the message as necessary.
Reply through a `mailto:` link.
Your mail application sends the reply.
The Worker sends no email.

The site has no mailing list.

Spam protection has several layers.
The default protection needs no third party.
The form has a honeypot field.
The site checks the number of links.
The site also checks submission timing.
D1 rate limits protect the form.

The limit is 5 attempts per connection each hour.
The same limit applies to each email address.
A global limit allows 30 attempts each hour.
Validation failures count toward the limit.
Spam attempts also count toward the limit.
The form start time has a server signature.
The site stores only a hash of the IP address.

Edit the contact introduction in Settings.
Edit the owner contact email in Settings.
Disable the contact form in Settings as necessary.
The page then shows social links and email.
The API then rejects form submissions.

A new site contains 1 sample inbox message.
The sample message shows the inbox function.
Clear demo data deletes that message.

## Spam protection with Turnstile

Turnstile protection is optional.
Use Turnstile after the site becomes public.
Set both Turnstile keys to enable protection.
The contact form then shows a Turnstile widget.
The login form also shows a Turnstile widget.
The widget theme matches the site theme.

The API verifies each token with Cloudflare.
Verification occurs before message storage.
Verification also occurs before password checks.

The API rejects a failed token.
The API also rejects a missing token.
The API also rejects an unverifiable token.
Verification never allows an unknown result.
Captcha failures do not count toward login lockout.

### Login lockout

The login allows 5 failures for each IP address in 15 minutes.
The login allows 10 failures for the account in 15 minutes.
That account limit counts failures from all IP addresses.
Thus an attacker could lock out the owner.
A trusted device prevents that lockout.
Each full login marks the browser as a trusted device.
The device cookie stays for 180 days.
A trusted device skips the account limit.
The per-IP limit still applies to a trusted device.
A password change or a TOTP change removes all trusted devices.

Set neither key to disable Turnstile.
No third-party Turnstile code then loads.
The honeypot and rate limits still protect the forms.
Set only 1 key for an incomplete configuration.
The dashboard Settings page reports that state.
The forms then stop with a clear error.

The forms do not run without protection.

Use these steps to enable Turnstile:

1. Open **Turnstile** in the Cloudflare dashboard.
   Use the account area, not a zone.
   Select **Add widget**.
   Name the widget after your site.
2. Add each allowed hostname.
   Add your domain, for example `example.com`.
   Add `www.example.com` if you use it.
   Add your `*.workers.dev` preview hostname.
   Add that hostname only for preview deploys.
   Add `localhost` for local development.

   Add that hostname only if necessary.
   The check fails on an unlisted hostname.
3. Select the **Managed** widget mode.
   Create the widget.
   Cloudflare shows a public **Site Key**.
   Cloudflare also shows a private **Secret Key**.
4. Add the site key to `wrangler.toml`.
   Put `TURNSTILE_SITE_KEY = "..."` under `[vars]`.
   Or add a Worker variable in the dashboard.
   Use Settings, Variables and Secrets.
   The site key is public by design.
   The browser receives the site key.
5. Set the secret key as a Worker secret.
   Never put the secret key in code.
   Never put the secret key in variables.

   ```sh
   npx wrangler secret put TURNSTILE_SECRET_KEY
   ```

6. Deploy the site again.
   Use `npm run deploy`.
   Open **Settings** in the dashboard.
   The Turnstile status must show protection is on.
   Send a test message from `/contact`.
   Sign out of the dashboard.

   Sign in to the dashboard again.
   Both widgets must pass the check.

Cloudflare provides test keys for local use.
The always-pass site key is `1x00000000000000000000AA`.
The always-pass secret is `1x0000000000000000000000000000000AA`.
The always-fail site key is `2x00000000000000000000AB`.
The always-fail secret is `2x0000000000000000000000000000000AA`.
Put test keys in `.dev.vars` for local tests.

Never use test keys in production.

## Privacy and terms pages

The `/privacy` page shows text from Settings.
The `/terms` page also shows text from Settings.
A new site contains starter legal text.
The starter text describes the actual site behavior.
Contact messages stay in D1.
The admin account uses TOTP.

The site uses essential cookies only.
The session uses 1 cookie.
A pending login uses a short cookie.
The theme choice uses local storage.
The theme choice is not a cookie.
Cloudflare Web Analytics counts visits.
That service sets no cookies.
The CSP allows its beacon script.
To stop it, turn off Web Analytics in Cloudflare.

The site has no tracking across sites.
The site therefore shows no cookie banner.
Cloudflare hosts the site.
R2 stores uploaded images.
The text also describes data retention.
The text also describes GDPR-style data rights.

Those rights include contact message deletion.

The site inserts the owner contact email automatically.
Use `{{contact_email}}` in the legal text.
The site also inserts the display name.
Use `{{display_name}}` in the legal text.
The site also inserts the site title.
Use `{{site_title}}` in the legal text.

The starter text is not legal advice.
Read the text in Settings.
Edit the text for your site.
Add text for your local law.
Update the privacy text before you add other analytics.
Update the consent system before you add other analytics.

Do the same before you add embeds.
Do the same before you add a newsletter.
The starter text states that none exist.

## Two-factor authentication

Two-factor authentication is optional.
Use two-factor authentication for better security.
Open **Security** in the dashboard.
Confirm your password.
Scan the QR code with an authenticator application.
Or enter the secret manually.

Enter the 6-digit code from the application.
No change occurs before code verification.
The site then shows 10 recovery codes.
The site shows those codes only once.
Save the codes in a safe place.
Do not save the codes only on your phone.

The system uses these rules:

- The standard is TOTP from RFC 6238.
- Each code uses a 30-second window.
- Each code has 6 digits.
- The system accepts 1 step of clock drift.
- Drift is valid in both directions.
- Each accepted code works only once.
- The system rejects a repeated code.
- Login has 2 steps with two-factor authentication.
- A correct password creates a pending login.
- A pending login lasts 5 minutes.
- A pending login allows 5 wrong codes.
- A correct password creates no session.
- A valid code creates the session.
- A recovery code can also create the session.
- Code attempts have rate limits.
- Password attempts also have rate limits.
- Recovery codes exist only as SHA-256 hashes.
- Each recovery code works only once.
- Generate a new recovery code set in Security.
- That action needs your password.
- That action also needs a current code.
- The old recovery codes stop immediately.
- Disable two-factor authentication in Security.
- That action needs your password.
- That action also needs a current code.
- A recovery code is valid for that action.
- That action signs out other sessions.
- The browser draws the QR code.
- The browser uses the otpauth URL.
- The secret goes to no QR service.
- The secret goes to no third-party service.

The server must read the TOTP secret.
The server needs the secret for code verification.
D1 stores the secret in the `admin_users` row.
Set `TOTP_SECRET_KEY` before enrollment.
The key needs 32 characters or more.
Enrollment fails without a correct key.
The application derives a key from that secret.
The application then uses AES-GCM encryption.

A leaked database alone does not reveal the secret.
Set that key only once.
Keep that key after enrollment.
A changed key stops authenticator code verification.
A removed key also stops authenticator code verification.
Recovery codes still work after that change.

Use a recovery code to disable two-factor authentication.
Then enroll again with the new key.
Without the key, enrollment stops with an error.
An old plain secret gets encryption after login.
Recovery codes remain hashed in each case.

## Account recovery

The site has no email password reset.
Use 1 of these 2 recovery methods:

1. Use a recovery code after phone loss.
   Enter the recovery code at login.
   Use the code instead of the 6-digit code.
   Then generate new recovery codes in Security.
   Or disable two-factor authentication.
   Then enroll the new phone.
2. Reset the admin account in D1.
   Use this method after password loss.
   Use this method after phone and code loss.
   You need access to the Cloudflare account.
   Clear the admin account in D1.
   Then complete the first setup again.

   Journal content remains unchanged.
   Settings and images remain unchanged.
   Only the admin row is deleted.
   Sessions are also deleted.
   Pending logins are also deleted.
   Recovery codes are also deleted.

```sh
# 1. Set a new setup token on the Worker.
npx wrangler secret put SETUP_TOKEN

# 2. Clear the admin account.
# Use your database name in the command.
# The SQL deletes no other data.
npx wrangler d1 execute your-database-name --remote --command "DELETE FROM recovery_codes; DELETE FROM pending_logins; DELETE FROM sessions; DELETE FROM admin_users;"
```

Open `/setup` on the site.
Enter the new setup token.
Create the admin account again.
Use a new password for the account.
Setup can create sample demo content again.
That occurs only without existing demo rows.

A cleared site receives sample entries again.
Clear those entries in the dashboard again.
Your entries remain unchanged.
Enable two-factor authentication again after recovery.
Delete the `SETUP_TOKEN` secret after recovery.

Use `--local` for a local database.
Replace `--remote` with `--local` in the command.
That command clears the local admin account.

## Local development

Use these commands:

```sh
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Set `SETUP_TOKEN` in `.dev.vars`.
Astro runs the Worker locally.
Miniflare provides local D1 state.
Miniflare also provides local R2 state.
Setup and login work without a network connection.
Uploads and the complete API also work locally.

Open `http://localhost:4321/setup` first.

Use these scripts:

| Script | Function |
| --- | --- |
| `npm run dev` | Local server with local D1 and R2 |
| `npm run build` | Production build |
| `npm run preview` | Production build preview |
| `npm run deploy` | Build and Wrangler deploy |
| `npm run typecheck` | Astro check and TypeScript check |
| `npm test` | Vitest unit and API tests |
| `npm run db:migrate:local` | Local D1 migrations |
| `npm run db:migrate:remote` | Production D1 migrations |

## Project structure

```text
src/pages/api/[...path].ts   Hono API mount at /api/*
src/pages/media/[...key].ts  R2 image service
src/server/app.ts            API routes
src/lib/schema.ts            Tables at first run
src/lib/auth.ts              Admin and D1 sessions
src/lib/totp.ts              TOTP and recovery codes
src/lib/crypto.ts            Passwords and tokens
src/lib/ratelimit.ts         Attempt limits
src/lib/turnstile.ts         Turnstile checks
src/lib/socials.ts           Social platforms and icons
src/lib/legal.ts             Starter legal text
src/lib/seed.ts              Demo content controls
src/lib/settings.ts          Editable site text
src/lib/images.ts            Upload and image URLs
src/lib/validation.ts        Input validation
src/lib/site.ts              Server page data
src/components/              Icons and page components
src/layouts/                 Public and dashboard layouts
src/scripts/                 Dashboard editor scripts
migrations/                  Explicit database migrations
tests/                       Vitest test suite
```

Passwords use PBKDF2-HMAC-SHA256.
The hash uses 600000 iterations in total.
Workers allows 100000 iterations in 1 call.
The code chains calls to reach the total.
Each password has a separate salt.
Session tokens exist only as SHA-256 hashes.
Pending login tokens also exist only as hashes.
The session cookie uses httpOnly.
The session cookie uses SameSite=Lax.

The session cookie uses Secure on HTTPS.
HTTPS uses the `__Host-session` cookie name.
A session ends after 7 idle days.
Security changes end other sessions.
Security changes also end pending logins.
Password attempts have rate limits.
TOTP code attempts also have rate limits.
Contact form attempts also have rate limits.
The contact form has a honeypot field.
The contact form also has spam checks.

Turnstile can add another check.
TOTP codes cannot repeat.
Recovery codes are hashed.
Each recovery code works once.
A secret token protects setup.
Setup closes after the first use.

Upload checks use file magic bytes.
The maximum upload size is 10 MB.
The system removes EXIF location data.
That rule covers JPEG, PNG, and WebP files.
Uploaded SVG files use a sandbox policy.
Security headers apply to pages and API responses.
Admin responses use no-store cache control.
Keep private files out of the media bucket.
Only upload folders and demo images are public.
The policy is a content security policy.
The site has no email recovery.
Use the account recovery procedure.

## Owner security checklist

Code controls cover the application rules.
Cloudflare controls need owner action.
Complete each step in the Cloudflare dashboard.

1. Set `SETUP_TOKEN` with 32 characters or more.
2. Finish setup soon after that step.
3. Delete `SETUP_TOKEN` after setup.
4. Set `TOTP_SECRET_KEY` with 32 characters or more.
5. Set that key before TOTP enrollment.
6. Set both Turnstile keys in production.
7. Confirm Turnstile state in the dashboard.
8. Add a WAF rate limit rule for `/api/contact`.
9. Add a WAF rate limit rule for `/api/auth/login`.
10. Add a rate limit rule for `/cdn-cgi/image/`.
11. Allow image transforms for this zone only.
12. Set a Cloudflare billing alert.
13. Confirm HSTS in the Cloudflare zone.
14. Confirm the workers.dev route is off.
15. Keep private files out of the R2 media bucket.
16. Use `npm ci` for lock file enforcement.
17. Run `npm audit` with registry access.
18. Run a git history secret scan on the real clone.

The audit report is in `docs/SECURITY-AUDIT.md`.
The report lists each finding and fix state.

## Upgrade note

The Cloudflare adapter stays at version 14.x.
Adapter 15 removed `wrangler.toml` support.
Adapter 15 uses the Cloudflare `cf` tool.
Adapter 15 also uses `cloudflare.config.ts`.
This project keeps the Wrangler workflow.
That workflow uses `wrangler.toml`.

That workflow also uses Wrangler D1 migrations.
That workflow also uses dashboard repository import.
Run `npx cf migrate` for a future upgrade.
That command creates `cloudflare.config.ts`.
That command reads `wrangler.toml`.
Expect build output in `.cloudflare/output/`.

## License

MIT. See the [LICENSE](LICENSE) file.
