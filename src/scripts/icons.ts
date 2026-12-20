/**
 * The function gives inline SVG text for dashboard parts in the browser.
 * The icon set in src/lib/icon-paths.ts gives the paths. The browser
 * icons match the server component in src/components/Icon.astro.
 */
import { ICON_PATHS, ICON_STROKE } from '../lib/icon-paths';

export function icon(name: string, size = 20): string {
  const body = ICON_PATHS[name] ?? ICON_PATHS.pencil;
  return `<svg class="icon icon-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${ICON_STROKE}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** The function gives the square for a custom checkbox field. */
export function checkboxDraw(): string {
  return `<svg class="box-draw" viewBox="0 0 28 28" aria-hidden="true"><path class="box" d="M6 4h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path class="tick" pathLength="1" d="M8 14.6l4.4 4.4L20.4 9"/></svg>`;
}
