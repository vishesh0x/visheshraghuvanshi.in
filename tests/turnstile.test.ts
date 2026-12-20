import { describe, expect, it, vi } from 'vitest';
import { turnstileStatus, verifyTurnstile } from '../src/lib/turnstile';
import { inferSocialKind, socialIcon, visibleSocialLinks } from '../src/lib/socials';

// Cloudflare's published Turnstile test keys: always pass and
// always fail. Real verification is mocked here; the live keys are
// exercised against the local site by hand.
const PASS_ENV = {
  TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
  TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
};
const FAIL_ENV = {
  TURNSTILE_SITE_KEY: '2x00000000000000000000AB',
  TURNSTILE_SECRET_KEY: '2x0000000000000000000000000000000AA',
};

describe('turnstileStatus', () => {
  it('reports off, on and incomplete honestly', () => {
    expect(turnstileStatus({})).toEqual({
      state: 'off',
      enabled: false,
      site_key: null,
    });
    expect(turnstileStatus(PASS_ENV)).toEqual({
      state: 'on',
      enabled: true,
      site_key: PASS_ENV.TURNSTILE_SITE_KEY,
    });
    expect(
      turnstileStatus({ TURNSTILE_SITE_KEY: PASS_ENV.TURNSTILE_SITE_KEY }).state,
    ).toBe('incomplete');
    expect(
      turnstileStatus({ TURNSTILE_SECRET_KEY: PASS_ENV.TURNSTILE_SECRET_KEY }).state,
    ).toBe('incomplete');
    expect(
      turnstileStatus({ TURNSTILE_SITE_KEY: '  ', TURNSTILE_SECRET_KEY: '' }).state,
    ).toBe('off');
  });
});

describe('verifyTurnstile with mocked siteverify', () => {
  it('skips verification when unconfigured, without calling fetch', async () => {
    const fetchMock = vi.fn();
    const result = await verifyTurnstile({}, undefined, '203.0.113.1', fetchMock);
    expect(result).toEqual({ ok: true, skipped: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes when siteverify says success, sending secret, token and IP', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, hostname: 'example.com' }),
    }));
    const result = await verifyTurnstile(PASS_ENV, 'token-1', '203.0.113.1', fetchMock);
    expect(result).toEqual({ ok: true, skipped: false });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, any];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(init.method).toBe('POST');
    expect(init.body.get('secret')).toBe(PASS_ENV.TURNSTILE_SECRET_KEY);
    expect(init.body.get('response')).toBe('token-1');
    expect(init.body.get('remoteip')).toBe('203.0.113.1');
  });

  it('rejects when siteverify says failure (always-fail test keys)', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: false, 'error-codes': ['invalid-input-response'] }),
    }));
    const result = await verifyTurnstile(FAIL_ENV, 'token-1', '', fetchMock);
    expect(result).toEqual({ ok: false, reason: 'rejected' });
  });

  it('rejects missing tokens without calling siteverify', async () => {
    const fetchMock = vi.fn();
    expect(await verifyTurnstile(PASS_ENV, '', '', fetchMock)).toEqual({
      ok: false,
      reason: 'missing_token',
    });
    expect(await verifyTurnstile(PASS_ENV, undefined, '', fetchMock)).toEqual({
      ok: false,
      reason: 'missing_token',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects on network errors and non-200 answers, never fails open', async () => {
    const throwing = vi.fn(async () => {
      throw new Error('down');
    });
    expect(await verifyTurnstile(PASS_ENV, 't', '', throwing)).toEqual({
      ok: false,
      reason: 'unverifiable',
    });
    const fiveHundred = vi.fn(async () => ({
      ok: false,
      json: async () => ({}),
    }));
    expect(await verifyTurnstile(PASS_ENV, 't', '', fiveHundred)).toEqual({
      ok: false,
      reason: 'unverifiable',
    });
    const garbage = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: 'yes' }),
    }));
    expect(await verifyTurnstile(PASS_ENV, 't', '', garbage)).toEqual({
      ok: false,
      reason: 'rejected',
    });
  });

  it('fails closed when only one key is configured', async () => {
    const fetchMock = vi.fn();
    const result = await verifyTurnstile(
      { TURNSTILE_SECRET_KEY: PASS_ENV.TURNSTILE_SECRET_KEY },
      'token-1',
      '',
      fetchMock,
    );
    expect(result).toEqual({ ok: false, reason: 'incomplete' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('social kind inference for older saved links', () => {
  it('recognises platforms from label or URL', () => {
    expect(inferSocialKind({ label: 'GitHub', url: 'https://github.com/x' })).toBe('github');
    expect(inferSocialKind({ label: 'Photos', url: 'https://instagram.com/x' })).toBe('instagram');
    expect(inferSocialKind({ label: 'X', url: 'https://x.com/x' })).toBe('x');
    expect(inferSocialKind({ label: 'Work', url: 'https://www.linkedin.com/in/x' })).toBe('linkedin');
    expect(inferSocialKind({ label: 'Videos', url: 'https://youtu.be/abc' })).toBe('youtube');
    expect(inferSocialKind({ label: 'Email', url: 'mailto:a@example.com' })).toBe('email');
    expect(inferSocialKind({ label: 'visheshraghuvanshi.cv', url: 'https://example.cv' })).toBe('website');
    expect(inferSocialKind({ label: 'Blog', url: 'https://blog.example.com' })).toBe('custom');
    expect(socialIcon({ label: 'Blog', url: 'https://blog.example.com' })).toBe('link');
    expect(
      socialIcon({ label: 'Anything', url: 'https://example.com', kind: 'youtube' }),
    ).toBe('youtube');
  });

  it('only non-empty links render', () => {
    expect(
      visibleSocialLinks([
        { label: 'GitHub', url: 'https://github.com/x' },
        { label: '', url: 'https://x.com/x' },
        { label: 'X', url: '  ' },
      ]),
    ).toHaveLength(1);
  });
});
