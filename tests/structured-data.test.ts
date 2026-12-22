import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/lib/settings';
import { bookNode, itemList, pageGraph } from '../src/lib/structured-data';
import type { Book, SiteSettings } from '../src/lib/types';

const origin = 'https://example.com';
const settings: SiteSettings = {
  ...DEFAULT_SETTINGS,
  site_title: 'Personal notes',
  display_name: 'Test Person',
  tagline: 'Notes about life.',
  bio: '',
  location: 'Indore',
  social_links: [{ label: 'GitHub', url: 'https://github.com/example' }],
};

const book: Book = {
  id: 'b1',
  title: 'A Book',
  author: 'An Author',
  status: 'finished',
  progress_percent: 100,
  current_page: null,
  total_pages: 200,
  rating: 4,
  note: 'Good.',
  favourite: false,
  started_at: null,
  finished_at: '2026-05-01',
  cover_image_key: null,
  cover_image_url: null,
  cover_image_alt: '',
  sort_order: 0,
  is_demo: false,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-05-02T00:00:00Z',
};

describe('structured data', () => {
  it('gives each page the website, the person, the page and the breadcrumbs', () => {
    const graph = pageGraph({
      settings,
      origin,
      url: `${origin}/bookshelf`,
      title: 'Bookshelf',
      description: 'Books.',
      schema: {
        type: 'CollectionPage',
        breadcrumbs: [{ name: 'Bookshelf', path: '/bookshelf' }],
        mainEntity: itemList('Bookshelf', `${origin}/bookshelf`, [bookNode(book, origin)]),
      },
    });
    const nodes = graph['@graph'] as Record<string, unknown>[];
    const types = nodes.map((node) => node['@type']);
    expect(types).toEqual(['WebSite', 'Person', 'CollectionPage', 'BreadcrumbList', 'ItemList']);
    const person = nodes[1];
    expect(person.name).toBe('Test Person');
    expect(person.sameAs).toEqual(['https://github.com/example']);
    expect(person.homeLocation).toEqual({ '@type': 'Place', name: 'Indore' });
    expect(nodes[2].mainEntity).toEqual({ '@id': `${origin}/bookshelf#list` });
    const crumbs = nodes[3].itemListElement as Record<string, unknown>[];
    expect(crumbs.map((crumb) => crumb.item)).toEqual([`${origin}/`, `${origin}/bookshelf`]);
  });

  it('makes the person the main entity of the profile page', () => {
    const graph = pageGraph({ settings, origin, url: `${origin}/`, title: 'Home', description: '', schema: { type: 'ProfilePage' } });
    const page = (graph['@graph'] as Record<string, unknown>[])[2];
    expect(page['@type']).toBe('ProfilePage');
    expect(page.mainEntity).toEqual({ '@id': `${origin}/#person` });
    expect(page).not.toHaveProperty('description');
  });

  it('describes a book with its author and the review of the owner', () => {
    const node = bookNode(book, origin);
    expect(node['@type']).toBe('Book');
    expect(node.author).toEqual({ '@type': 'Person', name: 'An Author' });
    expect(node.numberOfPages).toBe(200);
    expect(node.review).toMatchObject({
      '@type': 'Review',
      author: { '@id': `${origin}/#person` },
      reviewRating: { ratingValue: 4, bestRating: 5 },
      reviewBody: 'Good.',
      datePublished: '2026-05-01',
    });
  });

  it('adds no review when the book has no rating and no note', () => {
    expect(bookNode({ ...book, rating: null, note: '' }, origin)).not.toHaveProperty('review');
  });
});
