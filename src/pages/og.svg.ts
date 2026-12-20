/**
 * A generated social preview image. A page uses the image if
 * the page has no image and no uploaded logo. The image has an
 * ink background, the full name in a serif face and the tagline.
 */
import type { APIRoute } from 'astro';
import { logoMarkText } from '../lib/logo';
import { getSettings } from '../lib/site';

export const prerender = false;

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export const GET: APIRoute = async ({ request }) => {
  const settings = await getSettings(request);
  const name = settings.display_name.trim() || settings.site_title || 'Hello';
  // Georgia has an average glyph width near 0.5 em at this size.
  const nameSize = Math.min(150, Math.floor(1056 / Math.max(name.length, 1) / 0.5));
  const tagline = escapeXml(settings.tagline || 'A personal journal.');
  const mark = escapeXml(logoMarkText(settings));
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">` +
    `<rect width="1200" height="630" fill="#1B1915"/>` +
    `<rect x="72" y="64" width="64" height="64" rx="10" fill="#F4F1EA"/>` +
    `<text x="104" y="110" text-anchor="middle" font-family="Georgia, serif" font-size="38" fill="#1B1915">${mark}</text>` +
    `<text x="72" y="430" font-family="Georgia, serif" font-size="${nameSize}" letter-spacing="-3" fill="#F4F1EA">${escapeXml(name)}</text>` +
    `<rect x="72" y="476" width="64" height="3" fill="#E2774D"/>` +
    `<text x="72" y="540" font-family="Georgia, serif" font-style="italic" font-size="34" fill="#BFB7A6">${tagline}</text>` +
    `</svg>`;
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
};
