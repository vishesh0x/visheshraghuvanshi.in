import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { serveMedia } from '../../lib/images';

export const prerender = false;

/** The route gives a public image from R2. The route is GET /media/<key>. */
export const GET: APIRoute = async ({ params, request }) => {
  return serveMedia(env, params.key ?? '', request);
};
