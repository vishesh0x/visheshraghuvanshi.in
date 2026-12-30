import { expect, it, vi } from 'vitest';
vi.mock('astro:middleware', () => ({ defineMiddleware: (handler: unknown) => handler }));
import { onRequest } from '../src/middleware';

const visit = (url: string) =>
  (onRequest as any)({ request: new Request(url), locals: {} }, async () => new Response('page')) as Promise<Response>;

it('sends the www address to the apex and keeps the path', async () => {
  const response = await visit('https://www.visheshraghuvanshi.in/bookshelf?a=1');
  expect(response.status).toBe(308);
  expect(response.headers.get('location')).toBe('https://visheshraghuvanshi.in/bookshelf?a=1');
  expect((await visit('https://visheshraghuvanshi.in/')).status).toBe(200);
});
