import { describe, expect, it } from 'vitest';
import { robotsTxt, seoDescription, seoTitle, sitemapXml } from '../src/lib/seo';

describe('seo helpers', () => {
  const settings = { display_name: 'Vishesh Raghuvanshi', site_title: 'Personal notes' };

  it('puts the name in each page title', () => {
    expect(seoTitle('Personal notes', settings)).toBe('Vishesh Raghuvanshi · Personal notes');
    expect(seoTitle('Bookshelf', settings)).toBe('Bookshelf · Vishesh Raghuvanshi');
    expect(seoTitle('Vishesh Raghuvanshi', { ...settings, site_title: 'Vishesh Raghuvanshi' })).toBe(
      'Vishesh Raghuvanshi',
    );
  });

  it('cuts a long description at a word', () => {
    const long = 'word '.repeat(80);
    const result = seoDescription(long);
    expect(result.length).toBeLessThanOrEqual(160);
    expect(result.endsWith('…')).toBe(true);
    expect(seoDescription('  Short   text. ')).toBe('Short text.');
  });

  it('blocks private paths and names the sitemap', () => {
    const text = robotsTxt('https://example.com');
    expect(text).toContain('Disallow: /admin');
    expect(text).toContain('Disallow: /api/');
    expect(text).toContain('Sitemap: https://example.com/sitemap.xml');
  });

  it('writes a valid sitemap with escaped addresses and dates', () => {
    const xml = sitemapXml('https://example.com', [
      { path: '/' },
      { path: '/books/a&b', lastmod: '2026-12-20T10:00:00Z' },
      { path: '/bad', lastmod: 'not a date' },
    ]);
    expect(xml).toContain('<loc>https://example.com/books/a&amp;b</loc><lastmod>2026-12-20</lastmod>');
    expect(xml).toContain('<loc>https://example.com/bad</loc></url>');
  });
});
