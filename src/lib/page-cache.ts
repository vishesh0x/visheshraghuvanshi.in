/**
 * An edge cache for public pages.
 *
 * Each public page reads D1 on each visit. D1 can be far from the
 * visitor, so each page took about 1 to 3 seconds. This cache keeps
 * the HTML of a public page in the Cloudflare data center for 60
 * seconds. A visitor then gets the page with no D1 query.
 *
 * Only visitors with no session cookie use the cache. The owner always
 * gets a fresh page. Each dashboard change sets a new cache version
 * in the data center of the owner. The pages there then render again
 * at once. Other data centers show the change in 60 seconds or less.
 *
 * Each build has its own pages in the cache. A deploy removes the old
 * CSS file, so a page from the old build has no styles.
 */

export const PAGE_CACHE_SECONDS = 60;
/** astro.config.mjs sets the value in a build. The tests have no value. */
declare const __BUILD_ID__: string | undefined;
const VERSION_PATH = '/__page-cache-version';

const NO_CACHE_PREFIXES = [
  '/admin',
  '/api',
  '/media',
  '/login',
  '/setup',
  '/forgot',
  '/forgot-password',
  '/reset',
  '/reset-password',
  // The contact form has a signed start time for each visit.
  '/contact',
  '/og.svg',
  '/_astro',
  '/fonts',
  '/cdn-cgi',
];

function edgeCache(): Cache | null {
  const store = (globalThis as { caches?: CacheStorage & { default?: Cache } }).caches;
  return store?.default ?? null;
}

function hasSessionCookie(request: Request): boolean {
  const cookie = request.headers.get('cookie') ?? '';
  return /(?:^|;\s*)(?:__Host-)?(?:session|pending_login)=/.test(cookie);
}

/** The function tells if a request can use the page cache. */
export function isCacheablePageRequest(request: Request): boolean {
  if (request.method !== 'GET') return false;
  const url = new URL(request.url);
  if (url.protocol !== 'https:') return false;
  if (url.search) return false;
  const path = url.pathname;
  if (NO_CACHE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return false;
  }
  return !hasSessionCookie(request);
}

async function currentVersion(cache: Cache, origin: string): Promise<string> {
  const hit = await cache.match(new Request(`${origin}${VERSION_PATH}`));
  return hit ? await hit.text() : '0';
}

async function cacheKey(cache: Cache, request: Request): Promise<Request> {
  const url = new URL(request.url);
  const version = await currentVersion(cache, url.origin);
  const build = typeof __BUILD_ID__ === 'undefined' ? '0' : __BUILD_ID__;
  return new Request(`${url.origin}${url.pathname}?__v=${encodeURIComponent(`${build}-${version}`)}`);
}

/** The function gives a cached page, or null. */
export async function readCachedPage(request: Request): Promise<Response | null> {
  const cache = edgeCache();
  if (!cache) return null;
  try {
    const hit = await cache.match(await cacheKey(cache, request));
    if (!hit) return null;
    const headers = new Headers(hit.headers);
    headers.set('cache-control', 'private, no-cache');
    headers.set('x-page-cache', 'hit');
    return new Response(hit.body, { status: hit.status, headers });
  } catch {
    return null;
  }
}

/** The function stores a page. It changes nothing in the response to the visitor. */
export async function storePage(request: Request, response: Response): Promise<void> {
  const cache = edgeCache();
  if (!cache) return;
  if (response.status !== 200) return;
  if (!(response.headers.get('content-type') ?? '').includes('text/html')) return;
  if (response.headers.has('set-cookie')) return;
  try {
    const headers = new Headers(response.headers);
    headers.set('cache-control', `public, max-age=${PAGE_CACHE_SECONDS}`);
    const copy = new Response(response.body, { status: 200, headers });
    await cache.put(await cacheKey(cache, request), copy);
  } catch {
    // A cache error only means the next visit renders the page again.
  }
}

/** The function starts a new cache version after a dashboard change. */
export async function bumpPageCacheVersion(requestUrl: string): Promise<void> {
  const cache = edgeCache();
  if (!cache) return;
  try {
    const origin = new URL(requestUrl).origin;
    await cache.put(
      new Request(`${origin}${VERSION_PATH}`),
      new Response(String(Date.now()), {
        headers: { 'cache-control': 'public, max-age=86400', 'content-type': 'text/plain' },
      }),
    );
  } catch {
    // The old pages then expire after the normal 60 seconds.
  }
}
