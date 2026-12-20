# Text audit

## Purpose

This file lists the text sources in the project.
The text is generic.
The text uses ASD-STE100 style.
Instruction sentences have 20 words maximum.
Descriptive sentences have 25 words maximum.
Each instruction sentence has 1 instruction.
The text uses active voice and simple words.
The text has no idioms or slang.
Paragraphs have 6 sentences maximum.

## Text sources

| Source | Text type | Owner control |
| --- | --- | --- |
| `src/lib/settings.ts` | Default text and sample text | Dashboard Settings |
| `src/lib/seed.ts` | Sample entries | Dashboard editors |
| `src/lib/legal.ts` | Privacy text and terms text | Dashboard Settings |
| `src/pages/` | Page labels and page text | Code, with Settings text |
| `src/components/` | Labels and empty states | Code |
| `src/layouts/` | Navigation and footer labels | Code, with Settings text |
| `src/server/app.ts` | API messages and error text | Code |
| `src/lib/` | Validation and error text | Code |
| `src/scripts/` | Dashboard status text | Code |
| `README.md` | Setup and use instructions | Repository text |
| `API.md` | API instructions | Repository text |
| `docs/` | Design notes | Repository text |
| `migrations/` | Database comments | Repository text |
| `tests/` | Test names and sample values | Repository text |

## Settings text

Settings store the site title and the display name.
Settings store the location and the time zone.
Settings store the hero suffix and the tagline.
Settings store the bio and the footer text.
Settings store the Now entries and the social links.
Settings store the contact text and the legal text.
Settings store the logo choice and the section notes.
The default location value is empty.
The default time zone value is empty.
The clock shows only with a location and a time zone.
The clock uses the Settings location and time zone.
The sample location is Sample City.
The sample time zone is UTC.

## Search result

The search covered code, tests, and documents.
The search covered configuration files and migrations.
The search terms were personal name and place terms.
The search terms also included personal site terms.
The search found no personal text in code.
The search found no personal text in defaults.
The search found no personal text in sample data.
Deployment identifiers still contain the domain name.
The identifiers are in `wrangler.toml`.
The identifiers are also in `astro.config.mjs`.
The database scripts in `package.json` use the database name.
A fork owner must change the deployment identifiers.
The README gives the change steps.

## Legal text

The legal text uses simple words.
The legal meaning did not change.
The text states that it is not legal advice.
The owner must review the legal text.
The owner can edit the legal text in Settings.
