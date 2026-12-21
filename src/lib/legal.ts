/**
 * Starter legal text for the privacy and terms pages.
 *
 * The text matches the current site behavior. The site stores
 * contact messages in D1. The site uses essential cookies only.
 * Cloudflare Web Analytics counts visits. Cloudflare hosts the site. R2 stores
 * uploaded images. Settings contains the text. The owner can edit
 * the text in the dashboard. The text is not legal advice. The
 * owner must review the text for local law. The owner must get
 * legal advice if the site does more in the future.
 *
 * The site replaces three placeholders with Settings values:
 * {{display_name}}, {{site_title}}, and {{contact_email}}.
 * The format is simple. A blank line starts a new paragraph. A
 * line with "## " is a heading. A line with "- " is a list item.
 * The site escapes all text. Pasted HTML shows as text.
 */

export const DEFAULT_PRIVACY_TEXT = `This page tells you what personal data this site collects. It also tells you the reason for the collection. It tells you what you can ask {{display_name}} to do with the data. This starter text is editable in the dashboard. The text is not legal advice. The owner must review the text for the correct local rules.

## Who operates this site

{{display_name}} operates this personal journal site ({{site_title}}). Send data questions to {{contact_email}}. You can also use the contact page. Use the same address for data rights requests.

## Data collection and purpose

- Contact messages. When you send a contact message, the site stores your name, email address, subject, message, and send time in the Cloudflare D1 database. For spam control and rate limits, the site keeps a one-way hash of your IP address for a short time. The site also keeps your email address for the same purpose, also for rejected spam messages. The owner uses the message only to read it and, if necessary, reply to you. The owner does not add you to a mailing list. The owner does not sell or share the data for marketing.
- The admin account. The site has 1 admin account for the owner. The database stores the admin email address and a salted password hash. The database never stores the password. If the owner enables two-factor authentication, the database stores the TOTP secret. The database also stores hashes of the recovery codes.
- Sessions. A session cookie keeps the owner signed in after login. The database stores only a hash of the session token. The database also stores login times. The database stores the browser and IP address from each login. The owner can use this data to cancel a session. A short pending-login cookie holds a hash in the database during two-factor code entry.
- Login and security attempts. For rate limits, the site stores the email address or account scope, the IP address, the result, and the time for login, setup, and security attempts. The site stores these records in plain text. The site deletes attempt records after about 1 day. Deletion runs during a later attempt. Contact attempt records hold a one-way hash of the IP address and the email address. The site deletes contact attempt records after about 2 days. Deletion runs during a later attempt.
- Uploaded images. The owner can upload photos and drawings. Cloudflare R2 stores the images. The site removes EXIF location data from JPEG, PNG, and WebP uploads. The site shows the images in public. All published content is public. A birthdate is also public if the owner sets a birthdate for the life-in-weeks view.
- Hosting logs. Cloudflare hosts the site. Cloudflare processes request data to show pages and protect the service. Request data can include IP addresses and browser details. The Cloudflare privacy policy applies to this processing.
- Visit counts. The site uses Cloudflare Web Analytics. This service counts page visits and measures page load speed. It sets no cookies and uses no local storage. It does not follow you across other sites. The owner sees totals, for example page visits, countries, and browsers.

## Cookies and local storage

The site sets essential cookies only. The cookies are the admin session cookie and a short pending-login cookie. The pending-login cookie is active during two-factor code entry. The browser stores your light or dark theme choice in local storage. The theme choice does not leave your device. Cloudflare Web Analytics counts visits without cookies. The site has no tracking across sites, advertising, or third-party embeds by default.

For this reason, the site has no cookie banner. There is no non-essential item for consent. If the owner enables Cloudflare Turnstile, the contact and login forms load the Turnstile widget. Turnstile checks the browser to separate people from bots. The check occurs before the site accepts a message or login. Before the owner adds other analytics or embeds, the owner must update this page and the consent system.

## Legal basis

Your consent is the legal basis for contact messages. You give consent when you send a message. A reply to a visitor is also a legitimate interest for a personal site. The site processes admin and session data to protect and operate the site. You can withdraw consent at any time. To withdraw consent, ask the owner to delete the message.

## Data sharing

The owner does not share data for marketing or sale. Cloudflare processes the site data as the hosting provider. Cloudflare provides Workers, the D1 database, and R2 storage. Links on this site can go to other services. Those services have separate privacy policies. This site does not control data collection by those services.

## Data retention

Contact messages stay in the dashboard inbox until the owner deletes the messages. Archived messages also stay until the owner deletes the messages. Ask the owner for early deletion of your message. The site deletes rate-limit records automatically in a few days. The site keeps admin account data for the life of the site. The site keeps uploaded images until the owner removes the images.

## Your rights

Data protection law, for example the GDPR or UK GDPR, can give you these rights:

- Ask for a copy of the personal data about you (access). This data includes a contact message from you.
- Ask the owner to correct incorrect data (rectification).
- Ask the owner to delete your data (erasure). Example: a contact message that you do not want on the site.
- Ask the owner to restrict processing during a data question.
- Get data from you in a portable format (portability). Example: a copy of your message.
- Object to processing for legitimate interests. Withdraw consent if consent was the legal basis.
- Complain to your local data protection authority about incorrect data handling. First, write to {{contact_email}} for a correction.

Send the request from the email address in your message. This step helps the owner find the correct message. The owner answers requests in 1 month. Most answers are sooner. Deletion removes a contact message from the database. Deletion does not recall a reply in your inbox.

## Children

This personal journal is not a service for children. Children must not send personal data with the contact form.

## Security

The site hashes passwords with PBKDF2 and a per-account salt. The site stores session tokens and recovery codes only as hashes. Rate limits apply to login and contact form attempts. No system is perfect. The site holds a small amount of data by design. The data is a journal, 1 admin account, and an inbox.

## Changes

If data handling changes, the owner will update this page. The owner edits this text in dashboard Settings. The text on this page is the current version.

## Contact

Send questions about this page or your data to {{contact_email}}. You can also use the contact page.`;

export const DEFAULT_TERMS_TEXT = `These starter terms are for a personal journal site. The owner can edit the terms in the dashboard. The terms are not legal advice. The owner must review the terms. The owner must add text that local law requires. Example: the governing law.

## The site

{{site_title}} is the personal journal of {{display_name}}. The journal has a life list, books, drawings, milestones, and notes. Any person can read the journal. The site is not a shop or a service. The site has no support desk. Pages can change or disappear.

## The content

The words and images on this site are the property of {{display_name}}, unless a page states a different rule. You can link to pages on this site. You can quote short parts with a link to the source page. Do not publish full pages again. Do not state that the writing or drawings are your work. Do not use the content for commercial purposes without permission.

Book titles, book covers, and other works are the property of their creators.

## The contact form

Use the contact page only for genuine messages to the owner. Do not send spam, bulk messages, or automated messages. Do not send advertising or harassment. Do not send unlawful content. Do not send personal data of other people without permission. The privacy policy describes message storage in the site inbox.

A message does not guarantee a reply. The owner reads genuine messages.

## No advice

Journal text about books, habits, health, money, or travel is personal text. The text is not professional advice. Do not use the text for decisions that need a qualified professional.

## Links to other sites

This site has links to other sites. The links can go to social profiles and other websites of the owner. The owner does not control those sites. Those sites have separate content and policies.

## Availability

The site is available in its current form. The owner does not promise continuous availability. The owner does not promise an error-free or unchanged site. Demo and sample content is fictional. Labels identify demo and sample content.

## Liability

These terms do not limit liability if the law prohibits a limit. In all other cases, the owner is not liable for loss from use of this site. The owner is not liable for loss from no access to this site or content.

## Changes to these terms

The owner can update these terms when the site changes. The terms on this page are the current version. Continued use after a change means acceptance of the new terms.

## Contact

Send questions about these terms to {{contact_email}}. You can also use the contact page.`;
