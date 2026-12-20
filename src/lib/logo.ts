/**
 * The site logo: a clean generic mark by default, changeable in
 * dashboard Settings without touching code.
 *
 * Choices: an initial in a rounded square (the default), an initial
 * in a circle, an asterisk, a plain wordmark, or an uploaded image
 * stored in R2. A custom letter or short text can replace the
 * initial. The same helpers drive the navbar, footer, dashboard,
 * favicon and the social preview fallback, so they never drift.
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

/** True when the uploaded image should actually be shown. */
export function logoUsesUpload(settings: LogoSettings): boolean {
  return settings.logo_preset === 'upload' && settings.logo_image_key.trim() !== '';
}

/** Short text inside the square or circle mark. */
export function logoMarkText(settings: LogoSettings): string {
  const custom = settings.logo_text.trim();
  if (custom) return custom.slice(0, 3);
  const initial = settings.display_name.trim().charAt(0);
  return (initial || 'Y').toUpperCase();
}

/** Text for the plain wordmark preset. */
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

/** Standalone SVG for the chosen mark, used as the favicon. */
export function logoSvg(settings: LogoSettings): string {
  const ink = '#171512';
  const paper = '#FAFAF7';
  const vermilion = '#E8501E';
  if (settings.logo_preset === 'asterisk') {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
      `<rect width="64" height="64" rx="14" fill="${ink}"/>` +
      `<g stroke="${paper}" stroke-width="7" stroke-linecap="round">` +
      `<path d="M32 14v36"/><path d="M16.4 23l31.2 18"/><path d="M47.6 23L16.4 41"/></g>` +
      `<circle cx="32" cy="32" r="4.5" fill="${vermilion}"/></svg>`
    );
  }
  if (settings.logo_preset === 'wordmark') {
    const text = escapeXml(logoWordmarkText(settings).slice(0, 2).toUpperCase());
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
      `<rect width="64" height="64" rx="14" fill="${paper}"/>` +
      `<text x="30" y="43" text-anchor="middle" font-family="Archivo, Arial, sans-serif" ` +
      `font-size="30" font-weight="800" fill="${ink}">${text}</text>` +
      `<circle cx="52" cy="41" r="4" fill="${vermilion}"/></svg>`
    );
  }
  const text = escapeXml(logoMarkText(settings));
  const size = text.length > 1 ? 24 : 34;
  const shape =
    settings.logo_preset === 'initial-circle'
      ? `<circle cx="32" cy="32" r="30" fill="${ink}"/>`
      : `<rect width="64" height="64" rx="14" fill="${ink}"/>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${shape}` +
    `<text x="32" y="44" text-anchor="middle" font-family="Archivo, Arial, sans-serif" ` +
    `font-size="${size}" font-weight="800" fill="${paper}">${text}</text></svg>`
  );
}

/**
 * Favicon href: the uploaded image when one is chosen, otherwise a
 * generated SVG data URI for the preset, so the tab icon always
 * matches the logo in Settings.
 */
export function logoFaviconHref(settings: LogoSettings): string {
  if (logoUsesUpload(settings)) {
    return mediaUrl(settings.logo_image_key) ?? '';
  }
  return `data:image/svg+xml,${encodeURIComponent(logoSvg(settings))}`;
}

/**
 * Social preview fallback when a page has no image of its own: the
 * uploaded logo, or the generated poster at /og.svg.
 */
export function logoOgImage(settings: LogoSettings): string {
  if (logoUsesUpload(settings)) {
    return mediaUrl(settings.logo_image_key) ?? '/og.svg';
  }
  return '/og.svg';
}
