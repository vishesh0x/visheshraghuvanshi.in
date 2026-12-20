/**
 * The env values control Cloudflare Turnstile.
 *
 * The contact form and the login page show the widget if the owner
 * set TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY. TURNSTILE_SITE_KEY
 * is a public Worker var. TURNSTILE_SECRET_KEY is a Worker secret.
 * The API checks the token with Cloudflare siteverify before the
 * system stores a message or checks a password. The API rejects a
 * failed token, a missing token, and a token with no check result.
 * The check never accepts a token after an error.
 *
 * The site shows no widget if the owner set no keys. The site sends
 * no request to a third party. The honeypot and the D1 rate limit
 * protect the forms. A configuration with 1 key only is incomplete.
 * The status and the dashboard show the incomplete state. The forms
 * reject requests until the owner corrects the configuration. An
 * incomplete setup cannot remove the spam protection.
 */
import type { AppEnv } from './types';

export type TurnstileState = 'on' | 'off' | 'incomplete';

export interface TurnstileStatus {
  state: TurnstileState;
  enabled: boolean;
  /** The public site key for the widget. The value exists only with a complete configuration. */
  site_key: string | null;
}

export function turnstileStatus(
  env: Pick<AppEnv, 'TURNSTILE_SITE_KEY' | 'TURNSTILE_SECRET_KEY'>,
): TurnstileStatus {
  const siteKey = env.TURNSTILE_SITE_KEY?.trim() ?? '';
  const secret = env.TURNSTILE_SECRET_KEY?.trim() ?? '';
  if (siteKey && secret) return { state: 'on', enabled: true, site_key: siteKey };
  if (!siteKey && !secret) return { state: 'off', enabled: false, site_key: null };
  return { state: 'incomplete', enabled: false, site_key: null };
}

export const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type TurnstileResult =
  | { ok: true; skipped: boolean }
  | { ok: false; reason: 'missing_token' | 'rejected' | 'unverifiable' | 'incomplete' };

type FetchLike = (
  input: string,
  init: { method: string; body: FormData; signal?: AbortSignal },
) => Promise<{ ok: boolean; status?: number; json: () => Promise<unknown> }>;

export interface TurnstileExpectation {
  /** The host name of the current request. */
  hostname?: string;
  /** The widget action value, for example contact or login. */
  action?: string;
}

/**
 * The function checks 1 widget token. The function skips the check
 * without a configuration. The caller still uses the honeypot and
 * the rate limit. Cloudflare must accept the token with a complete
 * configuration. A network error, a status other than 200, and a
 * success value of false reject the token.
 */
export async function verifyTurnstile(
  env: Pick<AppEnv, 'TURNSTILE_SITE_KEY' | 'TURNSTILE_SECRET_KEY'>,
  token: unknown,
  ip: string,
  fetchImpl: FetchLike | undefined = undefined,
  expected: TurnstileExpectation = {},
): Promise<TurnstileResult> {
  const status = turnstileStatus(env);
  if (status.state === 'off') return { ok: true, skipped: true };
  if (status.state === 'incomplete') return { ok: false, reason: 'incomplete' };
  if (typeof token !== 'string' || !token.trim()) {
    return { ok: false, reason: 'missing_token' };
  }
  const form = new FormData();
  form.set('secret', env.TURNSTILE_SECRET_KEY!.trim());
  form.set('response', token.trim());
  if (ip) form.set('remoteip', ip);
  let data: unknown;
  try {
    const doFetch = fetchImpl ?? (fetch as unknown as FetchLike);
    const response = await doFetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.error(`[turnstile] The siteverify service returned HTTP ${response.status}.`);
      return { ok: false, reason: 'unverifiable' };
    }
    data = await response.json();
  } catch (error) {
    // The function rejects the token. The log gives the owner a record of the error.
    console.error('[turnstile] The system cannot reach the siteverify service:', error);
    return { ok: false, reason: 'unverifiable' };
  }
  const success =
    typeof data === 'object' &&
    data !== null &&
    (data as { success?: unknown }).success === true;
  if (!success) {
    const codes = (data as { 'error-codes'?: unknown })['error-codes'];
    console.error('[turnstile] The siteverify service rejected the token:', codes ?? 'The response has no error codes.');
    return { ok: false, reason: 'rejected' };
  }
  // A token for a different host or action is not valid here.
  const record = data as { hostname?: unknown; action?: unknown };
  if (
    expected.hostname &&
    (typeof record.hostname !== 'string' ||
      record.hostname.toLowerCase() !== expected.hostname.toLowerCase())
  ) {
    console.error('[turnstile] The token hostname does not match this host.');
    return { ok: false, reason: 'rejected' };
  }
  if (expected.action && record.action !== expected.action) {
    console.error('[turnstile] The token action does not match this form.');
    return { ok: false, reason: 'rejected' };
  }
  return { ok: true, skipped: false };
}
