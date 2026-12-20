import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { app } from '../../server/app';

export const prerender = false;

/**
 * Mounts the Hono API under /api/*. Hono routes are registered
 * without the /api prefix, so strip it before handing over.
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
