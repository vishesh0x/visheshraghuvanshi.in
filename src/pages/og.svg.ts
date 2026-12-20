/**
 * A generated social preview image. A page uses the image if
 * the page has no image and no uploaded logo. The image has an
 * ink background, the full name in a serif face and the tagline.
 */
import type { APIRoute } from 'astro';
import { logoMarkText } from '../lib/logo';
import { getSettings } from '../lib/site';

export const prerender = false;

/**
 * Colours for the standalone SVG image. A standalone SVG
 * cannot use CSS variables. The values match the tokens
 * --ink, --paper, the dark theme --accent, and the dark
 * theme --ink2 in global.css.
 */
const OG_COLOURS = {
  ink: '#1B1915',
  paper: '#F4F1EA',
  accent: '#E2774D',
  ink2: '#BFB7A6',
} as const;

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
    `<rect width="1200" height="630" fill="${OG_COLOURS.ink}"/>` +
    `<rect x="72" y="64" width="64" height="64" rx="10" fill="${OG_COLOURS.paper}"/>` +
    `<text x="104" y="110" text-anchor="middle" font-family="Georgia, serif" font-size="38" fill="${OG_COLOURS.ink}">${mark}</text>` +
    `<text x="72" y="430" font-family="Georgia, serif" font-size="${nameSize}" letter-spacing="-3" fill="${OG_COLOURS.paper}">${escapeXml(name)}</text>` +
    `<rect x="72" y="476" width="64" height="3" fill="${OG_COLOURS.accent}"/>` +
    `<text x="72" y="540" font-family="Georgia, serif" font-style="italic" font-size="34" fill="${OG_COLOURS.ink2}">${tagline}</text>` +
    `</svg>`;
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
};
