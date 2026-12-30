/**
 * Astro middleware sets security headers on each response.
 * Admin and auth pages get no-store cache control.
 * Public pages get private no-cache control for the browser.
 * Anonymous visits to public pages use the edge page cache.
 * src/lib/page-cache.ts gives the rules.
 * API and media routes set a cache value in route code.
 * This middleware keeps an existing cache value.
 */
import { defineMiddleware } from 'astro:middleware';
import { withSecurityHeaders } from './lib/headers';
import { isCacheablePageRequest, readCachedPage, storePage } from './lib/page-cache';

const NO_STORE_PREFIXES = [
  '/admin',
  '/login',
  '/setup',
  '/forgot',
  '/forgot-password',
  '/reset',
  '/reset-password',
];

export const onRequest = defineMiddleware(async (context, next) => {
  // The apex address is canonical. Send www visitors there.
  const url = new URL(context.request.url);
  if (url.hostname === 'www.visheshraghuvanshi.in') {
    url.hostname = 'visheshraghuvanshi.in';
    return withSecurityHeaders(new Response(null, { status: 308, headers: { location: url.href } }), url.href);
  }
  const cacheable = isCacheablePageRequest(context.request);
  if (cacheable) {
    const cached = await readCachedPage(context.request);
    if (cached) return cached;
  }
  const response = await next();
  const path = new URL(context.request.url).pathname;
  const noStore = NO_STORE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
  if (noStore) {
    const privatePage = withSecurityHeaders(response, context.request.url, 'no-store');
    // Search engines do not list the dashboard and the login pages.
    privatePage.headers.set('x-robots-tag', 'noindex, nofollow');
    return privatePage;
  }
  const page = withSecurityHeaders(response, context.request.url);
  if (cacheable && page.status === 200) {
    const store = storePage(context.request, page.clone());
    const cf = (context.locals as { cfContext?: { waitUntil(p: Promise<unknown>): void } }).cfContext;
    if (cf) cf.waitUntil(store);
    else await store;
  }
  return page;
});
