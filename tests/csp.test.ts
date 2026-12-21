import { describe, expect, it } from 'vitest';
import { CONTENT_SECURITY_POLICY } from '../src/lib/headers';

describe('content security policy', () => {
  const directive = (name: string) =>
    CONTENT_SECURITY_POLICY.split('; ').find((d) => d.startsWith(`${name} `)) ?? '';

  it('allows the Cloudflare Web Analytics beacon script', () => {
    expect(directive('script-src')).toContain('https://static.cloudflareinsights.com');
  });

  it('allows the beacon to send data', () => {
    expect(directive('connect-src')).toContain('https://cloudflareinsights.com');
  });

  it('allows no other third-party script host', () => {
    const hosts = directive('script-src')
      .split(' ')
      .filter((part) => part.startsWith('https://'));
    expect(hosts.sort()).toEqual([
      'https://challenges.cloudflare.com',
      'https://static.cloudflareinsights.com',
    ]);
  });
});
