/**
 * Starter legal text for /privacy and /terms.
 *
 * These are plain, honest defaults that match how the site actually
 * behaves (contact messages in D1, essential cookies only, no
 * analytics, Cloudflare hosting, R2 uploads). They are seeded into
 * Settings, so the owner edits them from the dashboard without
 * touching code. They are starter text, not legal advice: the
 * owner should read them, fill in anything local law requires, and
 * get proper advice if the site ever does more than this.
 *
 * Placeholders replaced at render time from Settings:
 * {{display_name}}, {{site_title}}, {{contact_email}}.
 * Formatting is deliberately tiny: blank lines split paragraphs,
 * lines starting with "## " are headings, lines starting with "- "
 * are list items. Nothing else is interpreted, and all text is
 * escaped, so pasted HTML shows as text.
 */

export const DEFAULT_PRIVACY_TEXT = `This page explains, in plain words, what personal data this site collects, why, and what you can ask {{display_name}} to do about it. It is starter text that the site owner can edit in the dashboard. It is not legal advice, and the owner should review it for their own situation.

## Who runs this site

This is a personal journal site run by {{display_name}} ({{site_title}}). For anything about your data, write to {{contact_email}} or use the contact page. That is also the address for the data rights requests described below.

## What is collected, and why

- Contact messages. If you send a message through the contact form, the name, email address, subject and message you type are stored in the site database (Cloudflare D1), together with the time it was sent. A one way hash of your IP address, and the email address you entered, are kept briefly for spam and rate limiting, including for messages turned away as spam. Your message is used only to read it and, if needed, reply to you. It is not added to a mailing list and it is not sold or shared for marketing.
- The admin account. The site has one admin account, used by the owner to edit the journal. The database stores the admin email address, a salted password hash (never the password itself), and, if two-factor authentication is turned on, the TOTP secret and hashes of the recovery codes.
- Sessions. When the owner logs in, a session cookie keeps them logged in. Only a hash of the session token is stored in the database, along with login times and the browser and IP address seen at login, so sessions can be revoked.
- Uploaded images. Photos and drawings the owner uploads are stored in Cloudflare R2 and served publicly on the site. Anything the owner publishes here, including a birthdate if they choose to set one for the life-in-weeks view, is public by design.
- Hosting logs. The site runs on Cloudflare. Like any host, Cloudflare processes request data such as IP addresses and browser details to serve pages and keep the service secure, under Cloudflare's own privacy policy.

## Cookies and local storage

This site sets only essential cookies: the admin session cookie, and a short lived pending login cookie while a two-factor code is being entered. Your light or dark theme choice is kept in your browser's local storage, not in a cookie, and it never leaves your device. There is no analytics, no tracking, no advertising and no third party embeds by default, so there is no cookie banner: there is nothing non-essential to consent to. If the owner has turned on Cloudflare Turnstile spam protection, the contact and login forms load that widget from Cloudflare, which checks your browser to tell people from bots before a message or login is accepted. If the owner ever adds analytics or other embeds, this page and the consent setup need updating first.

## Legal basis

Contact messages are processed with your consent, given by sending the message, and because replying to people who write in is a legitimate interest of running a personal site. Admin account and session data are processed to secure and operate the site. You can withdraw consent for a contact message at any time by asking for it to be deleted.

## Who data is shared with

Nobody, for marketing or sale. The site's data is processed by Cloudflare as the hosting provider (Workers, D1 database and R2 storage). Links on this site lead to other services, such as social profiles; those services have their own privacy policies and this site does not control what they collect when you visit them.

## How long data is kept

Contact messages stay in the dashboard inbox until the owner deletes them. Archived messages are kept until deleted the same way. If you want yours gone sooner, ask and it will be deleted. Rate limiting records are pruned automatically within days. Admin account data is kept while the site exists. Uploaded images are kept until the owner removes them.

## Your rights

Where data protection law such as the GDPR or UK GDPR applies, you have the right to:

- Ask for a copy of the personal data held about you (access), including any contact message you sent.
- Ask for wrong data to be corrected (rectification).
- Ask for your data to be deleted (erasure), for example a contact message you no longer want kept.
- Ask for processing to be restricted while a question about the data is sorted out.
- Receive data you provided in a portable format (portability), such as a copy of your message.
- Object to processing based on legitimate interests, and withdraw consent where consent was the basis.
- Complain to your local data protection authority if you believe your data has been handled badly. Please write to {{contact_email}} first so it can be put right.

To use any of these, email {{contact_email}} from the address you used in your message, so the right message can be found. Requests are answered within one month, usually much sooner. Deleting a contact message removes it from the database; it cannot recall a reply already sent to your inbox.

## Children

This is a personal journal, not a service aimed at children, and the contact form is not intended for children to send personal data through.

## Security

Passwords are hashed with PBKDF2 and a per account salt. Session tokens and recovery codes are stored only as hashes. Login and contact form attempts are rate limited. No system is perfect, but the data held here is deliberately small: a journal, one admin account, and an inbox.

## Changes

If how the site handles data changes, this page will be updated and the change will be visible here. The owner reviews this text in the dashboard settings; the version on this page is the current one.

## Contact

Questions about this page, or about your data: {{contact_email}}, or the contact page on this site.`;

export const DEFAULT_TERMS_TEXT = `These are plain starter terms for a personal journal site, editable by the owner in the dashboard. They are not legal advice, and the owner should review them, including adding anything local law requires, such as a governing law.

## What this site is

{{site_title}} is the personal journal of {{display_name}}: a life list, books, drawings, milestones and notes, published for anyone who wants to read along. It is not a shop, a service or a publication with a support desk. Pages may change or disappear as the journal is kept.

## The content

Unless a page says otherwise, the words and images on this site belong to {{display_name}}. You are welcome to link to pages here and to quote short extracts with a link back. Please do not republish whole pages, pass the writing or drawings off as your own, or use them commercially without asking first. Book titles, covers and other works mentioned belong to their own creators.

## Using the contact form

The contact page is for genuine messages to the owner. Please do not use it for spam, bulk or automated messages, advertising, harassment, or anything unlawful, and do not send other people's personal data without their permission. Messages are stored in the site inbox as described in the privacy policy. Sending a message does not guarantee a reply, though genuine ones are read.

## No advice

Anything written here about books, habits, health, money, travel or anything else is one person's journal, not professional advice. Do not rely on it for decisions that need a qualified professional.

## Links to other sites

This site links to other places, including social profiles and the owner's other websites. Those sites are not controlled from here, and their content and policies are their own.

## Availability

The site is provided as it is, when it is up. There is no promise that it will always be available, error free, or unchanged. Demo or sample content, where shown, is fictional and labelled as such.

## Liability

Nothing here limits liability that cannot be limited by law. Beyond that, the owner is not liable for loss arising from using, or being unable to use, this personal site or its content.

## Changes to these terms

These terms may be updated as the site changes. The version on this page is the current one, and continuing to use the site after a change means accepting the updated terms.

## Contact

Questions about these terms: {{contact_email}}, or the contact page on this site.`;
