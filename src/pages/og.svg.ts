/**
 * Generated social preview poster, used when a page has no image of
 * its own and no uploaded logo. Flat vermilion field, giant first
 * name, mono colophon: the footer poster in miniature.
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
  const firstName = (settings.display_name.trim().split(/\s+/)[0] || 'Hello')
    .toUpperCase();
  const nameSize = Math.min(190, Math.floor(1040 / Math.max(firstName.length, 1) / 0.62));
  const tagline = escapeXml(settings.tagline || 'A personal journal, kept in the open.');
  const mark = escapeXml(logoMarkText(settings));
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">` +
    `<rect width="1200" height="630" fill="#E8501E"/>` +
    `<rect x="72" y="64" width="72" height="72" rx="16" fill="#171512"/>` +
    `<text x="108" y="118" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-size="42" font-weight="800" fill="#FAFAF7">${mark}</text>` +
    `<text x="168" y="118" font-family="Archivo, Arial, sans-serif" font-size="34" font-weight="700" fill="#FFF6EC">${escapeXml(settings.display_name)}</text>` +
    `<text x="72" y="230" font-family="Space Mono, monospace" font-size="22" letter-spacing="3" fill="#FFF6EC" opacity="0.85">A PERSONAL JOURNAL, ANNOTATED</text>` +
    `<text x="66" y="520" font-family="Archivo, Arial, sans-serif" font-size="${nameSize}" font-weight="800" letter-spacing="-4" fill="#FFF6EC">${escapeXml(firstName)}<tspan fill="#171512">.</tspan></text>` +
    `<text x="72" y="578" font-family="Georgia, serif" font-style="italic" font-size="30" fill="#FFF6EC">${tagline}</text>` +
    `</svg>`;
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
};
