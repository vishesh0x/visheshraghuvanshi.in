/**
 * The site logo uses a generic mark by default. The owner can
 * change the logo in dashboard Settings. The owner does not change code.
 *
 * The choices are an initial in a rounded square, an initial in a
 * circle, an asterisk, a plain wordmark, and an uploaded image in
 * R2. The rounded square is the default. A custom letter or short
 * text can replace the initial. The same helpers control the
 * navbar, the footer, the dashboard, the favicon, and the social
 * preview image. The parts then match.
 */
import { mediaUrl } from './images';
import type { LogoPreset, SiteSettings } from './types';

export const LOGO_PRESETS = [
  'initial-square',
  'initial-circle',
  'asterisk',
  'wordmark',
  'upload',
] as const satisfies readonly LogoPreset[];

export const LOGO_PRESET_LABELS: Record<LogoPreset, string> = {
  'initial-square': 'Initial in a rounded square',
  'initial-circle': 'Initial in a circle',
  asterisk: 'Asterisk',
  wordmark: 'Plain wordmark',
  upload: 'Uploaded image',
};

type LogoSettings = Pick<
  SiteSettings,
  'display_name' | 'logo_preset' | 'logo_image_key' | 'logo_text'
>;

/** The function returns true if the site must show the uploaded image. */
export function logoUsesUpload(settings: LogoSettings): boolean {
  return settings.logo_preset === 'upload' && settings.logo_image_key.trim() !== '';
}

/** The function gives the short text in the square mark or the circle mark. */
export function logoMarkText(settings: LogoSettings): string {
  const custom = settings.logo_text.trim();
  if (custom) return custom.slice(0, 3);
  const initial = settings.display_name.trim().charAt(0);
  return (initial || 'Y').toUpperCase();
}

/** The function gives the text for the plain wordmark preset. */
export function logoWordmarkText(settings: LogoSettings): string {
  return settings.logo_text.trim() || settings.display_name.trim() || 'Your Name';
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Colours for the standalone logo SVG.
 *
 * Exception to the token rule: a standalone SVG file cannot
 * use CSS variables from global.css. The values match the
 * light theme tokens --text, --background, and --accent. A token
 * change needs a change in this list too.
 */
export const LOGO_COLOURS = {
  ink: '#14204F',
  paper: '#FFFFFF',
  accent: '#F08A1C',
} as const;

/** The function gives a standalone SVG for the mark. The site uses the SVG as the favicon. */
export function logoSvg(settings: LogoSettings): string {
  const { ink, paper, accent } = LOGO_COLOURS;
  if (settings.logo_preset === 'asterisk') {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
      `<rect width="64" height="64" rx="0" fill="${ink}"/>` +
      `<g stroke="${paper}" stroke-width="7" stroke-linecap="round">` +
      `<path d="M32 14v36"/><path d="M16.4 23l31.2 18"/><path d="M47.6 23L16.4 41"/></g>` +
      `<circle cx="32" cy="32" r="4.5" fill="${accent}"/></svg>`
    );
  }
  if (settings.logo_preset === 'wordmark') {
    const text = escapeXml(logoWordmarkText(settings).slice(0, 2).toUpperCase());
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
      `<rect width="64" height="64" rx="0" fill="${paper}"/>` +
      `<text x="30" y="43" text-anchor="middle" font-family="Arial Narrow, Arial, sans-serif" font-weight="700" ` +
      `font-size="32" fill="${ink}">${text}</text>` +
      `<circle cx="52" cy="41" r="4" fill="${accent}"/></svg>`
    );
  }
  const text = escapeXml(logoMarkText(settings));
  const size = text.length > 1 ? 24 : 34;
  const shape =
    settings.logo_preset === 'initial-circle'
      ? `<circle cx="32" cy="32" r="30" fill="${ink}"/>`
      : `<rect width="64" height="64" rx="0" fill="${ink}"/>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${shape}` +
    `<text x="32" y="44" text-anchor="middle" font-family="Arial Narrow, Arial, sans-serif" font-weight="700" ` +
    `font-size="${size + 4}" fill="${paper}">${text}</text></svg>`
  );
}

/**
 * The function gives the favicon href. The href gives the uploaded
 * image if the owner selected the image. The href gives a generated
 * SVG data URI for a preset in other cases. The tab icon then
 * matches the logo in Settings.
 */
export function logoFaviconHref(settings: LogoSettings): string {
  if (logoUsesUpload(settings)) {
    return mediaUrl(settings.logo_image_key) ?? '';
  }
  return `data:image/svg+xml,${encodeURIComponent(logoSvg(settings))}`;
}

/**
 * The function gives a social preview image for a page with no
 * image. The function gives the uploaded logo or the generated
 * image at /og.svg.
 */
export function logoOgImage(settings: LogoSettings): string {
  if (logoUsesUpload(settings)) {
    return mediaUrl(settings.logo_image_key) ?? '/og.svg';
  }
  return '/og.svg';
}
