/**
 * Helpers for search engines and link previews: page titles,
 * descriptions, robots.txt, sitemap.xml and llms.txt.
 */
import type { Book, Drawing, LifeItem, Milestone, Note, SiteSettings } from './types';

type TitleSettings = Pick<SiteSettings, 'display_name' | 'site_title'>;

/**
 * Each title ends with the name of the person. Search results then
 * show the name. The home page title is the name and the site title.
 */
export function seoTitle(title: string, settings: TitleSettings): string {
  const name = settings.display_name.trim();
  const site = settings.site_title.trim();
  const brand = name || site;
  if (!title || title === site || title === brand) {
    return site && name && site !== name ? `${name} · ${site}` : brand;
  }
  return `${title} · ${brand}`;
}

/** Search results show about 160 characters. The text stops at a word. */
export function seoDescription(text: string | null | undefined, max = 160): string {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:]+$/, '')}…`;
}

/** Paths that search engines must not crawl. */
export const DISALLOWED_PATHS = [
  '/admin',
  '/api/',
  '/login',
  '/setup',
  '/forgot',
  '/reset',
] as const;

export function robotsTxt(origin: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    ...DISALLOWED_PATHS.map((path) => `Disallow: ${path}`),
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

export interface SitemapEntry {
  path: string;
  /** An ISO date or date-time. */
  lastmod?: string | null;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function sitemapXml(origin: string, entries: SitemapEntry[]): string {
  const urls = entries.map((entry) => {
    const loc = `<loc>${escapeXml(new URL(entry.path, origin).href)}</loc>`;
    const date = entry.lastmod ? entry.lastmod.slice(0, 10) : '';
    const lastmod = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `<lastmod>${date}</lastmod>` : '';
    return `  <url>${loc}${lastmod}</url>`;
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.join('\n') +
    '\n</urlset>\n'
  );
}

/* ---------- llms.txt ---------- */

export interface LlmsData {
  settings: SiteSettings;
  books: Book[];
  lifeItems: LifeItem[];
  milestones: Milestone[];
  drawings: Drawing[];
  /** Published notes, the newest first. */
  notes?: Note[];
  /** The Now entries, as label and text. */
  now: { label: string; text: string }[];
}

const BOOK_STATUS: Record<Book['status'], string> = {
  reading: 'Reading now',
  finished: 'Finished',
  want: 'Want to read',
};

/** Markdown text must not break the link and list syntax. */
function mdText(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/([\[\]])/g, '\\$1').trim();
}

/**
 * The llms.txt file (https://llmstxt.org): a short Markdown map of the
 * site for AI tools. All text comes from the settings and the entries.
 * Demo entries are not in the file.
 */
export function llmsTxt(origin: string, data: LlmsData): string {
  const { settings } = data;
  const real = <T extends { is_demo: boolean }>(items: T[]) => items.filter((item) => !item.is_demo);
  const books = real(data.books);
  const life = real(data.lifeItems);
  const milestones = real(data.milestones);
  const drawings = real(data.drawings);
  const notes = real(data.notes ?? []).filter((note) => note.status === 'published');
  const name = settings.display_name.trim() || settings.site_title.trim();
  const link = (label: string, path: string, note?: string) =>
    `- [${mdText(label)}](${new URL(path, origin).href})${note ? `: ${mdText(note)}` : ''}`;

  const lines: string[] = [`# ${mdText(name)}`, ''];
  if (settings.tagline.trim()) lines.push(`> ${mdText(settings.tagline)}`, '');
  const about = [
    settings.bio.trim(),
    settings.location.trim() ? `Location: ${settings.location.trim()}.` : '',
  ].filter(Boolean);
  if (about.length) lines.push(mdText(about.join(' ')), '');

  const sections: string[] = [link('Home', '/')];
  if (notes.length) sections.push(link('Notes', '/notes', `${notes.length} ${notes.length === 1 ? 'note' : 'notes'} that I write`));
  if (data.now.length) sections.push(link('Now', '/now', 'What I read, draw and learn at the moment'));
  if (life.length) sections.push(link('Life list', '/life-list', `${life.length} ${life.length === 1 ? 'dream' : 'dreams'}, with steps`));
  if (books.length) sections.push(link('Bookshelf', '/bookshelf', `${books.length} ${books.length === 1 ? 'book' : 'books'}, with ratings and notes`));
  if (drawings.length) sections.push(link('Sketchbook', '/sketchbook', 'Drawings, with dates'));
  if (milestones.length) sections.push(link('Milestones', '/milestones', 'Important dates'));
  sections.push(link('Contact', '/contact'));
  lines.push('## Sections', '', ...sections, '');

  if (notes.length) {
    lines.push('## Notes', '');
    for (const note of notes) {
      const facts = [note.published_at ? note.published_at.slice(0, 10) : '', note.summary.trim()].filter(Boolean);
      lines.push(link(note.title, `/notes/${encodeURIComponent(note.slug)}`, facts.join('. ')));
    }
    lines.push('');
  }
  if (data.now.length) {
    lines.push('## Now', '', ...data.now.map((entry) => `- ${mdText(entry.label)}: ${mdText(entry.text)}`), '');
  }
  if (life.length) {
    lines.push('## Life list', '');
    for (const item of life) {
      const done = item.ladder.filter((step) => step.done).length;
      const notes = [
        item.ladder.length ? `${done} of ${item.ladder.length} steps done` : '',
        item.status === 'done' ? 'Done' : item.next_rung.trim() ? `Next step: ${item.next_rung.trim()}` : '',
      ].filter(Boolean);
      lines.push(link(item.title, `/life-list/${encodeURIComponent(item.id)}`, notes.join('. ')));
    }
    lines.push('');
  }
  if (books.length) {
    lines.push('## Bookshelf', '');
    for (const book of books) {
      const notes = [
        book.author.trim() ? `by ${book.author.trim()}` : '',
        BOOK_STATUS[book.status],
        book.rating !== null ? `rated ${book.rating} of 5` : '',
        book.favourite ? 'a favourite' : '',
      ].filter(Boolean);
      lines.push(link(book.title, `/bookshelf/${encodeURIComponent(book.id)}`, notes.join(', ')));
    }
    lines.push('');
  }
  if (milestones.length) {
    lines.push('## Milestones', '');
    for (const milestone of milestones) {
      lines.push(link(milestone.title, `/milestones/${encodeURIComponent(milestone.id)}`, milestone.date.slice(0, 10)));
    }
    lines.push('');
  }
  if (drawings.length) {
    lines.push('## Sketchbook', '');
    for (const drawing of drawings) {
      lines.push(`- ${mdText(drawing.title || 'A drawing with no title')}${drawing.drawn_date ? `: ${drawing.drawn_date.slice(0, 10)}` : ''}`);
    }
    lines.push('');
  }
  const socials = settings.social_links.filter((entry) => /^https:\/\//i.test(entry.url.trim()) && entry.label.trim());
  if (socials.length) {
    lines.push('## Elsewhere', '', ...socials.map((entry) => `- [${mdText(entry.label)}](${entry.url.trim()})`), '');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}
