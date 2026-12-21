import { describe, expect, it } from 'vitest';
import { app } from '../src/server/app';
import { fakeEnv } from './helpers';
import type { AppEnv } from '../src/lib/types';

const ORIGIN = 'https://example.com';
const PASSWORD = 'a-long-enough-password';
const SETUP_TOKEN = 'test-setup-token-with-32-characters-or-more';
const EMAIL = 'owner@example.com';

async function call(env: AppEnv, path: string, body: unknown, ip: string, cookie?: string) {
  const headers = new Headers({
    origin: ORIGIN,
    'content-type': 'application/json',
    'cf-connecting-ip': ip,
  });
  if (cookie) headers.set('cookie', cookie);
  const response = await app.request(
    `${ORIGIN}${path}`,
    { method: 'POST', body: JSON.stringify(body), headers },
    env,
  );
  const cookies: Record<string, string> = {};
  for (const header of response.headers.getSetCookie()) {
    const pair = header.split(';')[0];
    const eq = pair.indexOf('=');
    if (eq > 0) cookies[pair.slice(0, eq)] = pair.slice(eq + 1);
  }
  return { status: response.status, cookies };
}

async function attack(env: AppEnv, count = 10) {
  for (let i = 0; i < count; i++) {
    const r = await call(env, '/auth/login', { email: EMAIL, password: 'wrong-password-1' }, `198.51.100.${i + 1}`);
    expect(r.status).toBe(401);
  }
}

describe('login lockout protection', () => {
  it('gives a device cookie at setup and at each full login', async () => {
    const env = fakeEnv();
    const setup = await call(env, '/auth/setup', { setupToken: SETUP_TOKEN, email: EMAIL, password: PASSWORD }, '203.0.113.1');
    expect(setup.status).toBe(201);
    expect(setup.cookies['__Host-device']).toBeTruthy();
    const login = await call(env, '/auth/login', { email: EMAIL, password: PASSWORD }, '203.0.113.1');
    expect(login.status).toBe(200);
    expect(login.cookies['__Host-device']).toBeTruthy();
  });

  it('lets the owner log in from a trusted device during an attack', async () => {
    const env = fakeEnv();
    const setup = await call(env, '/auth/setup', { setupToken: SETUP_TOKEN, email: EMAIL, password: PASSWORD }, '203.0.113.1');
    const device = `__Host-device=${setup.cookies['__Host-device']}`;
    await attack(env);
    // A browser without the cookie stays locked.
    const stranger = await call(env, '/auth/login', { email: EMAIL, password: PASSWORD }, '203.0.113.50');
    expect(stranger.status).toBe(429);
    // The trusted browser of the owner can still log in.
    const owner = await call(env, '/auth/login', { email: EMAIL, password: PASSWORD }, '203.0.113.50', device);
    expect(owner.status).toBe(200);
  });

  it('keeps the per-IP limit for a trusted device', async () => {
    const env = fakeEnv();
    const setup = await call(env, '/auth/setup', { setupToken: SETUP_TOKEN, email: EMAIL, password: PASSWORD }, '203.0.113.1');
    const device = `__Host-device=${setup.cookies['__Host-device']}`;
    for (let i = 0; i < 5; i++) {
      const r = await call(env, '/auth/login', { email: EMAIL, password: 'wrong-password-1' }, '203.0.113.7', device);
      expect(r.status).toBe(401);
    }
    const blocked = await call(env, '/auth/login', { email: EMAIL, password: PASSWORD }, '203.0.113.7', device);
    expect(blocked.status).toBe(429);
  });

  it('ignores a made-up device cookie', async () => {
    const env = fakeEnv();
    await call(env, '/auth/setup', { setupToken: SETUP_TOKEN, email: EMAIL, password: PASSWORD }, '203.0.113.1');
    await attack(env);
    const fake = await call(env, '/auth/login', { email: EMAIL, password: PASSWORD }, '203.0.113.60', '__Host-device=made-up-token');
    expect(fake.status).toBe(429);
  });
});
