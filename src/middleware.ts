/**
 * Astro middleware sets security headers on each response.
 * Admin and auth pages get no-store cache control.
 * Public pages get private no-cache control.
 * API and media routes set a cache value in route code.
 * This middleware keeps an existing cache value.
 */
import { defineMiddleware } from 'astro:middleware';
import { withSecurityHeaders } from './lib/headers';

const NO_STORE_PREFIXES = [
  '/admin',
  '/login',
  '/setup',
  '/dashboard',
  '/forgot',
  '/forgot-password',
  '/reset',
  '/reset-password',
];

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  const path = new URL(context.request.url).pathname;
  const noStore = NO_STORE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
  if (noStore) {
    return withSecurityHeaders(response, context.request.url, 'no-store');
  }
  return withSecurityHeaders(response, context.request.url);
});
