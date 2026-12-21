import type { APIRoute } from 'astro';
import { robotsTxt } from '../lib/seo';

export const prerender = false;

export const GET: APIRoute = ({ site, url }) =>
  new Response(robotsTxt((site ?? url).origin), {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
