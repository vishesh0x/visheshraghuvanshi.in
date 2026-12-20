import { describe, expect, it } from 'vitest';
import {
  LOGIN_MAX_FAILURES,
  LOGIN_WINDOW_MS,
  evaluateLoginRateLimit,
} from '../src/lib/ratelimit';

const now = Date.parse('2026-12-20T10:00:00Z');

describe('login rate limit', () => {
  it('allows attempts below the failure limit', () => {
    const failures = Array.from({ length: LOGIN_MAX_FAILURES - 1 }, (_, i) => now - i * 1000);
    const decision = evaluateLoginRateLimit(failures, now);
    expect(decision.locked).toBe(false);
  });

  it('locks at the failure limit and reports retry time', () => {
    const failures = Array.from(
      { length: LOGIN_MAX_FAILURES },
      (_, i) => now - (LOGIN_MAX_FAILURES - i) * 60_000,
    );
    const decision = evaluateLoginRateLimit(failures, now);
    expect(decision.locked).toBe(true);
    expect(decision.retryAfterSeconds).toBeGreaterThan(0);
    expect(decision.retryAfterSeconds).toBeLessThanOrEqual(LOGIN_WINDOW_MS / 1000);
  });

  it('ignores failures outside the window', () => {
    const old = Array.from(
      { length: LOGIN_MAX_FAILURES + 3 },
      () => now - LOGIN_WINDOW_MS - 1000,
    );
    expect(evaluateLoginRateLimit(old, now).locked).toBe(false);
  });
});
