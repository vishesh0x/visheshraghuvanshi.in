import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { serveMedia } from '../../lib/images';

export const prerender = false;

/** Public image serving from R2: GET /media/<key> */
export const GET: APIRoute = async ({ params, request }) => {
  return serveMedia(env, params.key ?? '', request);
};
