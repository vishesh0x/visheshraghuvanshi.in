/**
 * llms.txt: a Markdown map of the site for AI tools (https://llmstxt.org).
 * The text comes from the settings and the entries only.
 */
import type { APIRoute } from 'astro';
import { getHome, getList, nowEntries } from '../lib/site';
import { llmsTxt } from '../lib/seo';
import type { Drawing, Milestone } from '../lib/types';

export const prerender = false;

export const GET: APIRoute = async ({ request, site, url }) => {
  const [home, drawings, milestones] = await Promise.all([
    getHome(request),
    getList<Drawing>('/drawings', request),
    getList<Milestone>('/milestones', request),
  ]);
  const text = llmsTxt((site ?? url).origin, {
    settings: home.settings,
    books: home.books,
    lifeItems: home.life_items,
    milestones,
    drawings,
    now: nowEntries(home.settings).map((entry) => ({ label: entry.label, text: entry.text })),
  });
  return new Response(text, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
};
