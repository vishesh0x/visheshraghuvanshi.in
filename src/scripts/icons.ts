/**
 * Inline SVG strings for client-rendered dashboard pieces, from the
 * one shared icon set in src/lib/icon-paths.ts, so client icons are
 * identical to the server component in src/components/Icon.astro.
 */
import { ICON_PATHS, ICON_STROKE } from '../lib/icon-paths';

export function icon(name: string, size = 20): string {
  const body = ICON_PATHS[name] ?? ICON_PATHS.pencil;
  return `<svg class="icon icon-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${ICON_STROKE}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** Hand drawn checkbox square used by custom checkbox fields. */
export function checkboxDraw(): string {
  return `<svg class="box-draw" viewBox="0 0 28 28" aria-hidden="true"><path class="box" d="M5.4 3.8c5.8-.5 11.4-.4 17.2.2.5 5.6.4 11.2-.2 16.8-5.8.5-11.4.4-17.2-.2-.5-5.6-.4-11.2.2-16.8Z"/><path class="tick" pathLength="1" d="M8 14.6l4.4 4.4L20.4 9"/></svg>`;
}
