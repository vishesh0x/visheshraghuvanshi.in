/**
 * The sitemap lists the public pages and each entry page. Search
 * engines use it to find new entries. Demo entries are not in the list.
 */
import type { APIRoute } from 'astro';
import { getList } from '../lib/site';
import { sitemapXml, type SitemapEntry } from '../lib/seo';
import type { Book, LifeItem, Milestone } from '../lib/types';

export const prerender = false;

const STATIC_PATHS = [
  '/',
  '/now',
  '/life-list',
  '/bookshelf',
  '/sketchbook',
  '/milestones',
  '/dashboard',
  '/contact',
  '/privacy',
  '/terms',
];

type Entry = { id: string; updated_at: string; is_demo: boolean };

function newest(items: Entry[]): string | null {
  return items.reduce<string | null>(
    (latest, item) => (!latest || item.updated_at > latest ? item.updated_at : latest),
    null,
  );
}

export const GET: APIRoute = async ({ request, site, url }) => {
  const [life, books, milestones] = await Promise.all([
    getList<LifeItem>('/life-items', request),
    getList<Book>('/books', request),
    getList<Milestone>('/milestones', request),
  ]);
  const real = <T extends Entry>(items: T[]) => items.filter((item) => !item.is_demo);
  const lists: Record<string, Entry[]> = {
    '/life-list': real(life),
    '/bookshelf': real(books),
    '/milestones': real(milestones),
  };
  const entries: SitemapEntry[] = STATIC_PATHS.map((path) => ({
    path,
    lastmod: lists[path] ? newest(lists[path]) : null,
  }));
  for (const [base, items] of Object.entries(lists)) {
    for (const item of items) {
      entries.push({ path: `${base}/${encodeURIComponent(item.id)}`, lastmod: item.updated_at });
    }
  }
  return new Response(sitemapXml((site ?? url).origin, entries), {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
};
