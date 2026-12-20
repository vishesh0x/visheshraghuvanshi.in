import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { app } from '../../server/app';

export const prerender = false;

/**
 * The file mounts the Hono API under /api/*. The Hono routes have
 * no /api prefix. The code removes the prefix before the handoff.
 */
const handler: APIRoute = async ({ request }) => {
  const url = new URL(request.url);
  url.pathname = url.pathname.replace(/^\/api(?=\/|$)/, '') || '/';
  const forwarded = new Request(url, request);
  return app.fetch(forwarded, env);
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
