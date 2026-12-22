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

import { removeOldStarterNotes } from '../src/lib/settings';
describe('old starter notes', () => {
  it('removes the owner notes from saved legal text', () => {
    const old = 'This page tells you things. This starter text is editable in the dashboard. The text is not legal advice. The owner must review the text for the correct local rules.\n\n## Next';
    expect(removeOldStarterNotes(old)).toBe('This page tells you things.\n\n## Next');
  });
});

describe('llms.txt', () => {
  it('lists the sections and the real entries, and leaves out demo entries', async () => {
    const { llmsTxt } = await import('../src/lib/seo');
    const { DEFAULT_SETTINGS } = await import('../src/lib/settings');
    const base = { sort_order: 0, created_at: '2026-01-01', updated_at: '2026-01-02', cover_image_key: null, cover_image_url: null, cover_image_alt: '' };
    const text = llmsTxt('https://example.com', {
      settings: { ...DEFAULT_SETTINGS, display_name: 'Test Person', tagline: 'Notes [about] life.', bio: '', location: 'Indore', social_links: [{ label: 'GitHub', url: 'https://github.com/example' }] },
      books: [
        { ...base, id: 'b1', title: 'Real Book', author: 'An Author', status: 'finished', progress_percent: 100, current_page: null, total_pages: null, rating: 4, note: '', favourite: true, started_at: null, finished_at: null, is_demo: false },
        { ...base, id: 'b2', title: 'Demo Book', author: '', status: 'want', progress_percent: 0, current_page: null, total_pages: null, rating: null, note: '', favourite: false, started_at: null, finished_at: null, is_demo: true },
      ],
      lifeItems: [],
      milestones: [],
      drawings: [],
      now: [],
    });
    expect(text.startsWith('# Test Person\n\n> Notes \\[about\\] life.\n')).toBe(true);
    expect(text).toContain('Location: Indore.');
    expect(text).toContain('- [Bookshelf](https://example.com/bookshelf): 1 book, with ratings and notes');
    expect(text).toContain('- [Real Book](https://example.com/bookshelf/b1): by An Author, Finished, rated 4 of 5, a favourite');
    expect(text).not.toContain('Demo Book');
    expect(text).not.toContain('Life list');
    expect(text).toContain('- [GitHub](https://github.com/example)');
  });
});
