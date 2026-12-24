import { afterEach, describe, expect, it } from 'vitest';
import {
  bumpPageCacheVersion,
  isCacheablePageRequest,
  readCachedPage,
  storePage,
} from '../src/lib/page-cache';

class FakeCache {
  store = new Map<string, Response>();
  async match(request: Request) {
    const hit = this.store.get(request.url);
    return hit ? hit.clone() : undefined;
  }
  async put(request: Request, response: Response) {
    this.store.set(request.url, response.clone());
  }
}

afterEach(() => {
  delete (globalThis as { caches?: unknown }).caches;
  delete (globalThis as { __BUILD_ID__?: string }).__BUILD_ID__;
});

const page = () =>
  new Response('<p>Hello</p>', { headers: { 'content-type': 'text/html' } });

describe('page cache rules', () => {
  it('caches only anonymous GET requests for public pages', () => {
    expect(isCacheablePageRequest(new Request('https://example.com/'))).toBe(true);
    expect(isCacheablePageRequest(new Request('https://example.com/bookshelf/abc'))).toBe(true);
    expect(isCacheablePageRequest(new Request('https://example.com/admin'))).toBe(false);
    expect(isCacheablePageRequest(new Request('https://example.com/contact'))).toBe(false);
    expect(isCacheablePageRequest(new Request('https://example.com/login'))).toBe(false);
    expect(isCacheablePageRequest(new Request('https://example.com/?a=1'))).toBe(false);
    expect(isCacheablePageRequest(new Request('https://example.com/', { method: 'POST' }))).toBe(false);
    expect(
      isCacheablePageRequest(
        new Request('https://example.com/', { headers: { cookie: '__Host-session=abc' } }),
      ),
    ).toBe(false);
    expect(
      isCacheablePageRequest(
        new Request('https://example.com/', { headers: { cookie: '__Host-device=abc' } }),
      ),
    ).toBe(true);
  });

  it('stores a page, serves it, and drops it after a change', async () => {
    const cache = new FakeCache();
    (globalThis as { caches?: unknown }).caches = { default: cache };
    const request = new Request('https://example.com/now');
    expect(await readCachedPage(request)).toBeNull();
    await storePage(request, page());
    const hit = await readCachedPage(request);
    expect(hit).not.toBeNull();
    expect(hit!.headers.get('x-page-cache')).toBe('hit');
    expect(hit!.headers.get('cache-control')).toBe('private, no-cache');
    await bumpPageCacheVersion('https://example.com/api/admin/settings');
    expect(await readCachedPage(request)).toBeNull();
  });

  it('does not serve a page from an older build', async () => {
    (globalThis as { caches?: unknown }).caches = { default: new FakeCache() };
    const build = globalThis as { __BUILD_ID__?: string };
    const request = new Request('https://example.com/now');
    build.__BUILD_ID__ = 'old';
    await storePage(request, page());
    expect(await readCachedPage(request)).not.toBeNull();
    build.__BUILD_ID__ = 'new';
    expect(await readCachedPage(request)).toBeNull();
  });

  it('never stores a page that sets a cookie', async () => {
    const cache = new FakeCache();
    (globalThis as { caches?: unknown }).caches = { default: cache };
    const request = new Request('https://example.com/now');
    const response = page();
    response.headers.set('set-cookie', 'a=b');
    await storePage(request, response);
    expect(await readCachedPage(request)).toBeNull();
  });
});
