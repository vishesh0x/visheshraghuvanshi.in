# Security audit report

Site: visheshraghuvanshi.in
Code head: 93a1067
Date: 20 December 2026
Text style: ASD-STE100

## Summary

The audit found 0 Critical findings.
The audit found 1 High finding.
The audit found 10 Medium findings.
The audit found 13 Low findings.
The audit found 6 Info items.

The code has a strong base.
Password storage is correct in structure.
Session tokens are random.
The database stores token hashes only.
Admin routes have 1 shared guard.
SQL queries bind all values.
Output text gets escape treatment.
Upload checks test file type and content.

The main risks are rate limit races.
Parallel requests can pass count checks.
The setup window is open now.
Setup token guesses have no rate limit.
Pages set no security headers in code.
Admin responses set no cache rule.

Fix the High finding first.
Then finish setup with a long token.
Then fix the Medium findings in order.

## Fix status

Fix date: 20 December 2026.
The code fixes 1 High finding.
The code fixes 9 Medium findings in full.
M8 has a code fix and an owner key step.
The code fixes 12 Low findings.
L6 needs Cloudflare owner action only.
The code addresses all 6 Info items.
No design file changed for style.
Security code and security text changed only.

All 117 tests passed after the fix.
The test files are 11 files.
The type check had 0 errors.
The production build passed.
The Wrangler dry-run passed.
Desktop and mobile screenshots passed visual check.
Fonts and layout stayed the same in screenshots.
npm audit still failed with status 403.
Network policy blocked the audit endpoint.
That result is not a clean audit.

Workers rejects 1 PBKDF2 call over 100000 iterations.
The old 210000 iteration call could fail in production.
The new code chains calls of 100000 or fewer.
The total is 600000 iterations.
Local 600000 iteration work took about 174 ms.
The owner must confirm the Worker CPU plan.

Owner actions remain after deploy.
Set `SETUP_TOKEN` with 32 characters or more.
Finish setup soon after that step.
Delete `SETUP_TOKEN` after setup.
Set `TOTP_SECRET_KEY` with 32 characters or more.
Set that key before TOTP enrollment.
Set both Turnstile keys in production.
Confirm Turnstile state in the dashboard.
Add WAF rate limit rules in Cloudflare.
Cover contact, login, and image transform paths.
Allow image transforms for this zone only.
Set a Cloudflare billing alert.
Confirm HSTS in the Cloudflare zone.
Confirm the workers.dev route is off.
Run `npm audit` with registry access.
Run a git history secret scan on the real clone.

## Skill and method

The skill name is security-audit.
The zip has 678 files.
The zip has no author name in the skill file.
The zip has no version number in the skill file.
The README links the skill to a Cloudflare blog post.
That post describes a vulnerability discovery harness.

I extracted the zip to a safe folder.
I read the skill file first.
I read the audit class files for this site.
Those files cover web auth and client side risks.
Those files also cover cloud, supply chain, and data risks.

I ran 1 skill script.
The script is advise.cjs.
I read the script before I ran the script.
The script reads the repository only.
The script fetches no data.
The script runs no repository code.
The script advised 47 agents for a full audit.
That size is too large for this small site.
The site has 82 source files in 10 units.
I used a scaled form of the skill method.
Three reviewers read three areas.
Each reviewer cited file and line evidence.
I checked the High finding in the code myself.
I merged duplicate findings from the three parts.

I did not run the other skill scripts.
Those scripts plan and merge large agent fleets.
This audit did not need that machinery.
No script from the zip changed site code.

The skill added three things to this audit.
First, each finding names an attacker and a resource.
Second, the audit checked session and token life cycles.
Third, the audit checked stated claims against code.
Those steps found the High race finding.
Those steps also found document and code differences.

## Checks with numbers

All 92 tests passed.
The test files are 10 files.
The type check had 0 errors in the last check.
npm audit did not complete.
Network policy blocked the audit endpoint.
The registry gave status 403.
Vulnerability counts are therefore unknown.
That result is not a clean audit.

The lock file holds 551 packages.
All 551 packages resolve from registry.npmjs.org.
All 551 packages carry integrity hashes.
Two direct packages are behind latest.
One package is @astrojs/cloudflare 14.4.11.
Latest for that package is 15.0.0.
The pin is deliberate in astro.config.mjs.
One package is typescript 6.0.3.
Latest for that package is 7.1.2.
TypeScript is a dev dependency only.
No evidence links either gap to a security fix.

Live checks had a limit.
Direct requests did not reach the site.
A local egress proxy blocked each request.
One text fetch of the home page worked.
The title was Personal notes.
The name text was Your Name.
All counts were 0.
Setup is not complete on the live site.
Live header values need owner validation.

## High finding

### H1. Parallel TOTP guesses bypass the attempt limit

Status: Fixed in code.

Attacker: a person with the correct password.
That person also needs a pending login cookie.
Resource: the TOTP code check and the admin session.
Evidence: src/server/app.ts lines 750 to 790.
Evidence: src/lib/auth.ts lines 283 to 297.

The route checks the rate limit first.
The route verifies the code next.
The route records a failure after verification.
Parallel requests pass the first checks together.
Each parallel request tests 1 code guess.
The drift rule accepts 3 codes at 1 time.
Evidence: src/lib/totp.ts lines 24 to 27.

Impact: the attacker tests far more than 5 codes.
The pending login lasts 5 minutes.
Success gives a full admin session.

Fix: increment the attempt count before verification.
Use 1 atomic update with a limit condition.
Reject the request if the update changes no row.

## Medium findings

### M1. Setup token guesses have no rate limit

Status: Fixed in code. Owner action remains for the token value.

Attacker: any visitor before setup completes.
Resource: the first admin account.
Evidence: src/server/app.ts lines 599 to 618.
The route records no failed attempt.
The route applies no rate limit.
Code sets no minimum token length.
Setup is not complete on the live site.
A short token allows online guessing.
A correct guess claims the site first.

Fix: reject tokens with fewer than 32 characters.
Add the login attempt limit to setup.
Set a long random token now.
Finish setup soon after that step.
Delete the token immediately after setup.

### M2. Login limit allows IP rotation and parallel bursts

Status: Fixed in code.

Attacker: a person who knows the admin email.
Resource: the admin password.
Evidence: src/lib/ratelimit.ts lines 41 to 60.
Evidence: src/server/app.ts lines 646 to 689.
The limit key uses email and IP together.
A new IP address gives a new bucket.
Parallel requests pass before failure records exist.
Turnstile is optional and can be off.

Fix: add a global limit for the admin account.
Record each attempt before password verification.
Keep the IP limit as a second control.
Use a short delay, not a long lockout.
A long lockout lets an attacker block the owner.

### M3. Admin security actions have no attempt limit

Status: Fixed in code.

Attacker: a person with a stolen admin session.
Resource: password, TOTP state, recovery codes.
Evidence: src/server/app.ts lines 838 to 1010.
Change password has no rate limit.
Enrol and confirm have no rate limit.
Recovery replacement has no rate limit.
Disable has no rate limit.
Confirm needs a session and a code only.
Confirm does not ask for the password again.

Fix: apply 1 shared attempt limit.
Count failures before each check.
Require the password again at TOTP confirm.

### M4. Security changes keep old sessions valid

Status: Fixed in code.

Attacker: a person with an old session.
Resource: admin access after a security change.
Evidence: src/server/app.ts lines 904 to 971.
TOTP enable keeps other sessions valid.
Recovery replacement keeps all sessions valid.
A password change keeps pending logins valid.
Evidence: src/server/app.ts lines 848 to 851.
An old session stays valid for 30 days.

Fix: delete other sessions after TOTP enable.
Delete other sessions after recovery replacement.
Delete pending logins after each security change.
Rotate the current session token each time.

### M5. A pending TOTP secret never expires

Status: Fixed in code.

Attacker: a person with a stolen session.
That person also needs an old enrolment secret.
Resource: TOTP enrolment and recovery codes.
Evidence: src/lib/schema.ts lines 87 to 100.
The schema stores no pending secret expiry.
Confirm accepts that secret at any later time.
Confirm then shows 10 new recovery codes.

Fix: store a pending secret expiry time.
Use a 10 minute expiry limit.
Delete the pending secret after expiry.

### M6. Contact rate limit has a race

Status: Fixed in code. Owner action remains for a Cloudflare rule.

Attacker: any visitor.
Resource: the dashboard inbox and D1 storage.
Evidence: src/server/app.ts lines 496 to 562.
The server checks the limit at line 496.
The server records the attempt much later.
Validation failures record no attempt.
Parallel valid requests pass the check together.
The inbox list shows 200 messages only.
Spam can push real messages out of view.

Fix: record the attempt first in 1 atomic step.
Record validation failures as attempts.
Add a global hourly cap.
Add a per-email cap.
Add a Cloudflare rate limit rule also.

### M7. No request body size limit exists

Status: Fixed in code.

Attacker: any visitor.
Resource: Worker CPU, memory, and D1 reads.
Evidence: src/server/app.ts lines 116 to 122.
The server parses the full body first.
Field limits run after the parse.
No code checks content-length.
The upload route parses all multipart data first.
Evidence: src/server/app.ts line 1220.

Fix: reject a body over a set size.
Use 32 KB for the contact form.
Use 64 KB for other JSON routes.
Check content-length first.
Then count bytes in a stream.
Return status 413 for a large body.

### M8. Turnstile is off in the repo config

Status: Code part fixed. Owner action remains for Turnstile keys.

Attacker: any visitor.
Resource: the contact inbox and login form.
The site key line is a comment in wrangler.toml.
The check passes with no keys set.
Evidence: src/lib/turnstile.ts line 66.
A config with 1 key fails closed.
That part is correct.
The honeypot value comes from the client.
The start time comes from the client.
A missing start time gives no time test.
Evidence: src/server/app.ts lines 515 to 523.

Fix: set both Turnstile keys in production.
Confirm the state in the dashboard.
Require the start time field.
Sign the start time on the server.

### M9. Pages and API set no security headers

Status: Fixed in code. Owner must confirm zone HSTS.

Attacker: a third-party site owner.
Resource: login and setup forms.
A search found header code in 1 place only.
That place serves media files.
Evidence: src/lib/images.ts lines 173 to 178.
No middleware file exists.
No public _headers file exists.
Missing controls include CSP and HSTS.
Missing controls include frame protection.
Missing controls include Referrer-Policy.
A third-party page can frame the login page.
SameSite cookies limit admin frame risk.
Login clickjacking risk remains.

Fix: add 1 Astro middleware for headers.
Set CSP with frame-ancestors none.
Set X-Content-Type-Options to nosniff.
Set a strict Referrer-Policy value.
Set HSTS in the Cloudflare zone.
Allow the Turnstile host in CSP if needed.

### M10. Admin responses set no cache rule

Status: Fixed in code.
Attacker: a later user of a shared browser.
Resource: inbox messages and recovery codes.
No cache-control value exists for admin pages.
No cache-control value exists for API JSON.
Evidence: src/server/app.ts lines 1012 to 1059.
Cloudflare defaults do not cache HTML or JSON.
Zone rules need validation.

Fix: set Cache-Control no-store on admin routes.
Set the same value on auth routes.
Set the same value on all API responses.

## Low findings

### L1. PBKDF2 uses 210000 iterations

Status: Fixed in code with chained PBKDF2 calls.

Evidence: src/lib/crypto.ts line 15.
OWASP guidance gives 600000 iterations.
Offline guessing is about 3 times faster.
Fix: raise the count after a CPU test.
Rehash after each successful login if needed.

### L2. TOTP secret encryption is optional

Status: Fixed in code. Owner action remains for the key value.

Evidence: src/lib/totp.ts lines 204 to 230.
Without a key, D1 stores plain base32 text.
The code accepts a key of any length.
Fix: require a key with 32 characters or more.
Re-encrypt a plain secret after key setup.

### L3. Login timing reveals the admin email

Status: Fixed in code.

Evidence: src/server/app.ts lines 684 to 689.
An unknown email skips the PBKDF2 check.
Response time can confirm the email address.
Fix: run a dummy PBKDF2 check.
Use the same iteration count.

### L4. Session cookies allow subdomain interference

Status: Fixed in code.

Evidence: src/lib/auth.ts lines 206 to 214.
Cookies have no __Host- name prefix.
A sibling subdomain can shadow the cookie.
Sessions last 30 days with no idle timeout.
Fix: use __Host- cookie names.
Add a shorter idle timeout.

### L5. Setup can create 2 admin rows in a race

Status: Fixed in code.

Evidence: src/server/app.ts lines 600 to 625.
Two parallel requests can pass the first check.
The schema makes only the email unique.
Fix: make admin creation 1 atomic insert.
Add a database constraint for 1 admin row.

### L6. Image transforms can raise cost

Status: Owner action in Cloudflare. No code fix can limit edge transforms.

Evidence: wrangler.toml sets transforms on.
Evidence: src/lib/images.ts line 155.
Each new size value is a new transform.
Fix: add a rate limit rule for that path.
Set a billing alert in Cloudflare.
Allow transforms for this zone only.

### L7. SVG type case can skip the CSP header

Status: Fixed in code.

Evidence: src/lib/images.ts lines 38 to 40.
Evidence: src/lib/images.ts lines 176 to 179.
The upload stores the client type as sent.
A capital type value skips the CSP test.
Browsers read MIME types with no case difference.
Only the owner can upload today.
Fix: store a normalized type from the allowlist.
Compare types in lower case at serve time.

### L8. Turnstile check ignores hostname

Status: Fixed in code.

Evidence: src/lib/turnstile.ts lines 77 to 94.
The check reads only the success value.
The fetch call sets no timeout.
Fix: check hostname and action values.
Add a timeout of 5 seconds.
Keep fail-closed behavior on timeout.

### L9. IP function trusts a forwarded header

Status: Fixed in code.

Evidence: src/server/app.ts lines 108 to 114.
The function uses cf-connecting-ip first.
The fallback uses x-forwarded-for.
A proxy setup can make limits useless.
Fix: use cf-connecting-ip only in production.
Return an empty value if that header is absent.

### L10. Public lists have no limit

Status: Fixed in code.

Evidence: src/server/app.ts lines 326 to 467.
Public routes return all rows.
Public pages set no cache header.
Fix: add a LIMIT to each public list.
Add a short public cache value.

### L11. Uploaded photos keep EXIF data

Status: Fixed for JPEG, PNG, and WebP files.

Evidence: src/server/app.ts lines 1251 to 1255.
No code strips EXIF data.
Originals are public at the media route.
A geotagged photo can reveal GPS coordinates.
Fix: strip EXIF data at upload.
Add a warning in the upload form meanwhile.

### L12. The workers.dev hostname can bypass zone controls

Status: Fixed in code. Owner must confirm the route state.

Evidence: wrangler.toml sets no workers_dev value.
Zone rules do not apply on that hostname.
App checks still apply on that hostname.
Fix: turn off the workers.dev route.
Do that step after the custom domain works.

### L13. Privacy text misses three small data uses

Status: Fixed in privacy text and cleanup code.

Login attempts store email and IP in plain text.
Evidence: src/lib/ratelimit.ts lines 62 to 83.
Rate limit deletion runs on the next attempt.
Session storage use is not in the privacy text.
Fix: add 1 line for each data use.
Or add a scheduled cleanup job.

## Info items

### I1. Media route serves each R2 key in public

Status: Fixed in code with a public folder rule.

Upload keys use a UUID value.
A visitor cannot guess an upload key.
Each bucket object is public with the key.
Keep the bucket for public images only.

### I2. Social links get no scheme check on read

Status: Fixed in code.

The write path allows safe schemes only.
Evidence: src/lib/validation.ts line 518.
The read path checks text type only.
Apply the same allowlist on read.

### I3. Upload checks run after the full parse

Status: Fixed in code with a total size cap.

The size cap is 10 MB.
The sniff test checks header bytes only.
Only the owner can upload today.
Cap total request size at the edge.

### I4. CSRF rule text overstates the code

Status: Fixed in API.md.

API.md states a same origin JSON rule.
Code checks Origin only if the header exists.
No modern browser CSRF path was found.
Correct the API text to match the code.

### I5. Demo reseed can overwrite owner settings

Status: Fixed in code.

Evidence: src/server/app.ts lines 1295 to 1308.
A settings flag writes all demo settings.
The route needs an admin session.
Require a confirmation value for that write.

### I6. Small information leaks in public output

Status: Fixed in code.

The Astro generator meta tag is present.
The health route returns a service name.
Error text names internal bindings in 2 places.
Remove the generator tag.
Keep error text generic.

## Controls verified correct

Setup returns 409 after an admin exists.
Setup returns 503 without a setup token.
Setup compares the token in constant time.
Passwords need 10 to 200 characters.
Each password gets a fresh 16 byte salt.
Session tokens use 32 random bytes.
D1 stores token hashes only.
Logout deletes session and pending rows.
A password change deletes all sessions.
TOTP disable deletes all sessions.
A pending login lasts 5 minutes.
Recovery codes store as hashes only.
Recovery code use has an atomic condition.
One middleware guards every admin API route.
Public routes serve public content only.
The only public write route is contact.
SQL queries bind all values.
No string-built SQL uses client values.
Inbox text gets escape treatment.
Astro escapes owner text in pages.
Social link writes allow safe schemes only.
Upload needs an admin session.
Upload checks type, size, and magic bytes.
Media keys use UUID values.
Media responses set nosniff.
Turnstile fails closed on errors.
No CORS middleware exists.
No analytics code exists.
Fonts load from local packages.
No real secret exists in the tree.
Demo data is fictional and labelled.
Gitignore covers env and secret files.
Error responses use generic text.

## Document and code differences

API.md overstates the same origin JSON rule.
API.md states a session rule for password change.
Code behavior is safer than that text.
API.md states a reseed protection rule.
A direct settings flag bypasses that rule.
README states setup closes after first use.
The parallel race is an exception.
README states a 5 code limit for pending login.
Parallel guesses are the real exception.

## Open questions for the owner

Does the live Worker have a SETUP_TOKEN secret?
How many characters does that token have?
Does the live Worker have both Turnstile keys?
Does the live Worker have a TOTP_SECRET_KEY secret?
How many characters does that key have?
Is the workers.dev route on?
Which zone header rules are on?
Which zone cache rules are on?
Do WAF rate limit rules exist?
Does the R2 bucket have a public domain?
Does the zone allow transforms from other origins?
Which build command does Cloudflare run?
Prefer npm ci for lock file enforcement.
Run npm audit with registry access.
Run a git history secret scan on the real clone.
The local tree has no .git directory.
History scan was impossible in this audit.

## Fix order

1. Fix H1, the parallel TOTP guess race.
2. Set a long setup token. Finish setup. Delete the token.
3. Fix M1 and M2, the setup and login limits.
4. Fix M3, M4, and M5, the admin security actions.
5. Fix M9 and M10, headers and cache rules.
6. Fix M6, M7, and M8, contact and body limits.
7. Set Turnstile keys. Set the TOTP encryption key.
8. Fix Low items in batches.
9. Correct document and code differences.
10. Run npm audit with registry access.
