/**
 * Cloudflare Turnstile, env gated.
 *
 * Both TURNSTILE_SITE_KEY (public Worker var) and
 * TURNSTILE_SECRET_KEY (Worker secret) set: the contact form and
 * login render the widget and the API verifies the token with
 * Cloudflare siteverify before storing a message or checking a
 * password. A failed, missing or unverifiable token is rejected;
 * verification never fails open.
 *
 * Neither set (local development, fresh forks): no widget, no
 * third party request, and the honeypot plus D1 rate limiting
 * protect the forms on their own. Exactly one set is a
 * misconfiguration: status reports it, the dashboard shows it,
 * and the forms fail closed until it is fixed, so a half finished
 * setup cannot silently drop the spam protection the owner asked
 * for.
 */
import type { AppEnv } from './types';

export type TurnstileState = 'on' | 'off' | 'incomplete';

export interface TurnstileStatus {
  state: TurnstileState;
  enabled: boolean;
  /** Public site key for the widget, only when fully configured. */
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
  init: { method: string; body: FormData },
) => Promise<{ ok: boolean; status?: number; json: () => Promise<unknown> }>;

/**
 * Verify one widget token. Unconfigured means skip (the caller
 * still applies honeypot and rate limiting). Configured means the
 * token must verify with Cloudflare; network errors, non-200
 * answers and success:false all reject.
 */
export async function verifyTurnstile(
  env: Pick<AppEnv, 'TURNSTILE_SITE_KEY' | 'TURNSTILE_SECRET_KEY'>,
  token: unknown,
  ip: string,
  fetchImpl: FetchLike = fetch as unknown as FetchLike,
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
    const response = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      body: form,
    });
    if (!response.ok) {
      console.error(`[turnstile] siteverify answered HTTP ${response.status}.`);
      return { ok: false, reason: 'unverifiable' };
    }
    data = await response.json();
  } catch (error) {
    // Fail closed, but leave a trace for the owner in Worker logs.
    console.error('[turnstile] siteverify unreachable:', error);
    return { ok: false, reason: 'unverifiable' };
  }
  const success =
    typeof data === 'object' &&
    data !== null &&
    (data as { success?: unknown }).success === true;
  if (!success) {
    const codes = (data as { 'error-codes'?: unknown })['error-codes'];
    console.error('[turnstile] siteverify rejected token:', codes ?? 'no codes');
    return { ok: false, reason: 'rejected' };
  }
  return { ok: true, skipped: false };
}
