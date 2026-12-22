/**
 * The sitemap lists the public pages and each entry page. Search
 * engines use it to find new entries. Demo entries are not in the list.
 * A section with no entries is not in the list, because visitors do
 * not see it in the navigation and the page has no content yet.
 */
import type { APIRoute } from 'astro';
import { getList, getSettings, lifeInWeeks, nowEntries } from '../lib/site';
import { sitemapXml, type SitemapEntry } from '../lib/seo';
import type { Book, Drawing, LifeItem, Milestone, Note } from '../lib/types';

export const prerender = false;

const STATIC_PATHS = [
  '/',
  '/notes',
  '/now',
  '/life-list',
  '/bookshelf',
  '/sketchbook',
  '/milestones',
  '/stats',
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
  const [settings, life, books, milestones, drawings, notes] = await Promise.all([
    getSettings(request),
    getList<LifeItem>('/life-items', request),
    getList<Book>('/books', request),
    getList<Milestone>('/milestones', request),
    getList<Drawing>('/drawings', request),
    getList<Note>('/notes', request),
  ]);
  const real = <T extends Entry>(items: T[]) => items.filter((item) => !item.is_demo);
  const lists: Record<string, Entry[]> = {
    '/life-list': real(life),
    '/bookshelf': real(books),
    '/milestones': real(milestones),
  };
  const drawingsReal = real(drawings);
  const hasContent = Object.values(lists).some((items) => items.length > 0) || drawingsReal.length > 0 || notes.length > 0;
  const notesReal = real(notes);
  const show: Record<string, boolean> = {
    '/notes': notesReal.length > 0,
    '/now': nowEntries(settings).length > 0,
    '/life-list': lists['/life-list'].length > 0,
    '/bookshelf': lists['/bookshelf'].length > 0,
    '/sketchbook': drawingsReal.length > 0,
    '/milestones': lists['/milestones'].length > 0,
    '/stats': hasContent || Boolean(lifeInWeeks(settings.birthdate ?? '')),
  };
  const lastmod: Record<string, string | null> = {
    '/now': settings.now_updated_at || null,
    '/sketchbook': newest(drawingsReal),
    '/notes': newest(notesReal),
  };
  const entries: SitemapEntry[] = STATIC_PATHS.filter((path) => show[path] ?? true).map((path) => ({
    path,
    lastmod: lists[path] ? newest(lists[path]) : (lastmod[path] ?? null),
  }));
  for (const note of notesReal) {
    entries.push({ path: `/notes/${encodeURIComponent(note.slug)}`, lastmod: note.updated_at });
  }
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
