/**
 * Helpers for search engines and link previews: page titles,
 * descriptions, robots.txt and sitemap.xml.
 */
import type { SiteSettings } from './types';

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
