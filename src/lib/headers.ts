/**
 * Security headers for pages, API responses, and media.
 * The CSP allows local fonts and local images.
 * The CSP allows the Turnstile host for script and frame.
 * The CSP allows the Cloudflare Web Analytics beacon.
 * Cloudflare adds that beacon script to each page.
 * The beacon loads from static.cloudflareinsights.com.
 * The beacon sends data to cloudflareinsights.com.
 * Inline theme script and style attributes need unsafe-inline.
 * Frame, object, base, and form rules stay strict.
 */

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://challenges.cloudflare.com https://cloudflareinsights.com",
  "frame-src https://challenges.cloudflare.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
].join('; ');

/** The function sets security headers on a Headers object. */
export function applySecurityHeaders(
  headers: Headers,
  requestUrl: string,
): void {
  let protocol = '';
  try {
    protocol = new URL(requestUrl).protocol;
  } catch {
    protocol = '';
  }
  const csp =
    protocol === 'https:'
      ? `${CONTENT_SECURITY_POLICY}; upgrade-insecure-requests`
      : CONTENT_SECURITY_POLICY;
  // Media responses carry a stricter sandbox CSP. Keep that value.
  if (!headers.has('content-security-policy')) {
    headers.set('content-security-policy', csp);
  }
  headers.set('x-content-type-options', 'nosniff');
  headers.set('x-frame-options', 'DENY');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  headers.set(
    'permissions-policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  );
  headers.set('cross-origin-opener-policy', 'same-origin');
  if (protocol === 'https:') {
    headers.set(
      'strict-transport-security',
      'max-age=31536000; includeSubDomains',
    );
  }
}

/** The function returns a response with security headers. */
export function withSecurityHeaders(
  response: Response,
  requestUrl: string,
  cacheControl?: string,
): Response {
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers, requestUrl);
  if (cacheControl) {
    headers.set('cache-control', cacheControl);
  } else if (!headers.has('cache-control')) {
    headers.set('cache-control', 'private, no-cache');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
