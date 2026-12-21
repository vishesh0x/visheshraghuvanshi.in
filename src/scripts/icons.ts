/**
 * The function gives inline SVG text for dashboard parts in the browser.
 * The icon set in src/lib/icon-paths.ts gives the paths. The browser
 * icons match the server component in src/components/Icon.astro.
 */
import { ICON_PATHS, iconStroke } from '../lib/icon-paths';

export function icon(name: string, size = 20): string {
  const body = ICON_PATHS[name] ?? ICON_PATHS.pencil;
  return `<svg class="icon icon-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${iconStroke(size)}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** The function gives the square for a custom checkbox field. */
export function checkboxDraw(): string {
  return `<svg class="box-draw" viewBox="0 0 28 28" aria-hidden="true"><path class="box" d="M4 4h20v20H4Z"/><path class="tick" d="M8.5 14.5l4 4 7-8"/></svg>`;
}
