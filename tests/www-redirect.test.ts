import { expect, it, vi } from 'vitest';
vi.mock('astro:middleware', () => ({ defineMiddleware: (handler: unknown) => handler }));
import { onRequest } from '../src/middleware';

const visit = (url: string) =>
  (onRequest as any)({ request: new Request(url), locals: {} }, async () => new Response('page')) as Promise<Response>;

it('sends the www address to the main address and keeps the path', async () => {
  const response = await visit('https://www.example.com/bookshelf?a=1');
  expect(response.status).toBe(308);
  expect(response.headers.get('location')).toBe('https://example.com/bookshelf?a=1');
  expect((await visit('https://example.com/')).status).toBe(200);
});
