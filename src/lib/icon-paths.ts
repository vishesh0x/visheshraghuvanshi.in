/**
 * The one geometric icon set, shared by the server component
 * (src/components/Icon.astro) and the client helper
 * (src/scripts/icons.ts) so the two can never drift apart.
 *
 * Drawing rules, tuned for reading clearly at 16px:
 * - 24px viewBox, stroke 1.7, round caps and joins, currentColor.
 * - One bold geometric silhouette per icon, in the spirit of the
 *   simple marks on grok.com and virek.in. No double outlines, no
 *   detail smaller than about 2 units, generous counters.
 * - Exactly one part per icon is vermilion (the dot-fill and
 *   fill-soft parts, coloured from global.css); the rest is ink.
 * - Named parts (rays, flag-cloth, page, squiggle, trail, key-turn,
 *   stamp-head and so on) are animated from global.css on hover,
 *   focus, active state or entry.
 * - Soft fills (class fill-soft) and solid dots (class dot-fill)
 *   are currentColor at low or full opacity. They give the flag,
 *   star, bookmark and sun a body at small sizes without turning
 *   the set into filled icons.
 * - Every stroked path carries pathLength="1" so stroke draw
 *   animations can use dasharray 1. Decorative by default: state
 *   is always also written in text next to the icon.
 */
export const ICON_STROKE = 1.7;

const p = (d: string, cls = '') =>
  `<path ${cls ? `class="${cls}" ` : ''}pathLength="1" d="${d}"/>`;
const c = (cx: number, cy: number, r: number, cls = '') =>
  `<circle ${cls ? `class="${cls}" ` : ''}pathLength="1" cx="${cx}" cy="${cy}" r="${r}"/>`;

export const ICON_PATHS: Record<string, string> = {
  /* Journal sections and chrome */
  notebook:
    p('M7.4 3.6h10.4c.8 0 1.4.6 1.4 1.4v13.8c0 .8-.6 1.4-1.4 1.4H7.4') +
    p('M7.4 3.6c-.9.2-1.6 1-1.6 2v12.6c0 1 .7 1.8 1.6 2') +
    p('M5.8 7.6h2.6M5.8 12h2.6M5.8 16.4h2.6', 'spiral') +
    p('M11.6 8.6c2-.2 3.9-.2 5.8.1', 'note-line') +
    p('M11.6 12.2c1.5-.2 3-.2 4.4.1', 'note-line') +
    p('M11.6 15.8c1.1-.1 2.2-.1 3.2.1', 'note-line'),
  sun:
    c(12, 12, 3.5, 'sun-core fill-soft') +
    c(12, 12, 0.9, 'dot-fill') +
    `<g class="rays">${p('M12 2.9v2.5')}${p('M12 18.6v2.5')}${p('M2.9 12h2.5')}${p('M18.6 12h2.5')}${p('M5.6 5.6l1.8 1.8')}${p('M16.6 16.6l1.8 1.8')}${p('M18.4 5.6l-1.8 1.8')}${p('M7.4 16.6l-1.8 1.8')}</g>`,
  flag:
    p('M5.8 21.2c.1-5.8.1-11.6 0-17.4') +
    p('M5.9 4c3.2-1.6 6.4 1.3 12.1-.3-.7 2.4-.7 4.4 0 6.7-5.7 1.7-8.9-1.3-12.1.3Z', 'flag-cloth fill-soft') +
    p('M3.6 21.3h5.4', 'flag-ground'),
  book:
    p('M12 6.6C10.1 5 7.5 4.4 4.4 4.8v13.6c3.1-.4 5.7.2 7.6 1.8 1.9-1.6 4.5-2.2 7.6-1.8V4.8c-3.1-.4-5.7.2-7.6 1.8Z') +
    p('M12 6.6v13.6', 'spine') +
    p('M12 6.6c1.7-1.4 3.9-2 6.4-1.9-.3 4.4-.3 8.9 0 13.3-2.5-.1-4.7.5-6.4 1.9', 'page') +
    p('M7 9.4c1.2-.1 2.4 0 3.5.4M7 12.8c1.2-.1 2.4 0 3.5.4', 'book-lines') +
    p('M16.9 5.6v5l-1.6-1.3-1.5 1.3V6.1', 'ribbon'),
  pencil:
    `<g class="pencil-body">${p('M15.6 3.9l4.5 4.5-9.9 9.9-5 1.3 1.3-5Z', 'fill-soft')}${p('M13.4 6.1l4.5 4.5')}${p('M6.5 15.4l2.4 2.4')}</g>` +
    p('M3.4 21.5c2.7-1.1 5.4.9 8.1-.1 1.4-.5 2.7-.5 4.1 0', 'squiggle'),
  path:
    p('M4.8 20.4c5.6.3 3.2-5.4 7.3-7.7 2.9-1.6 5.2-2.3 6.4-5.4', 'trail') +
    c(4.8, 20.4, 1.5, 'trail-dot dot-fill') +
    p('M18.6 2.2l1.1 2.5 2.7.3-2 1.9.5 2.7-2.3-1.3-2.3 1.3.5-2.7-2-1.9 2.7-.3Z', 'star-fill fill-soft'),
  chart:
    p('M4.2 3.8v15.4c0 .7.5 1.2 1.2 1.2h14.8') +
    p('M8.6 17v-4.8', 'bar') +
    p('M12.8 17V7.8', 'bar') +
    p('M17 17v-6.8', 'bar'),
  key:
    `<g class="key-turn">${c(7.9, 15.4, 4.4, 'key-bow fill-soft')}${c(7.9, 15.4, 1, 'dot-fill')}${p('M11.2 12.1L20.2 3.1')}${p('M16.8 6.5l3.1 3.1')}${p('M13.9 9.4l2.3 2.3')}</g>`,
  theme:
    `<g class="sun-part">${c(12, 12, 3.7, 'fill-soft')}${p('M12 3.1v2.3')}${p('M12 18.6v2.3')}${p('M3.1 12h2.3')}${p('M18.6 12h2.3')}${p('M5.7 5.7l1.7 1.7')}${p('M16.6 16.6l1.7 1.7')}${p('M18.3 5.7l-1.7 1.7')}${p('M7.4 16.6l-1.7 1.7')}</g>` +
    p('M20.3 14.8A8.7 8.7 0 1 1 9.2 3.7a7.1 7.1 0 0 0 11.1 11.1Z', 'moon-part fill-soft'),

  /* Dashboard and settings */
  compass:
    c(12, 12, 8.7) +
    p('M15.9 8.1l-2.1 5.7-5.7 2.1 2.1-5.7Z', 'needle fill-soft') +
    c(12, 12, 0.9, 'dot-fill'),
  sliders:
    p('M3.8 7.2h8.4') + p('M18.4 7.2h1.8') + c(15.3, 7.2, 2.2, 'knob fill-soft') +
    p('M3.8 16.8h2.6') + p('M12.6 16.8h7.6') + c(9.5, 16.8, 2.2, 'knob fill-soft'),
  logout:
    p('M14.6 4.4H7.2c-.9 0-1.6.7-1.6 1.6v12c0 .9.7 1.6 1.6 1.6h7.4') +
    p('M10.2 12h10.2', 'logout-arrow') +
    p('M16.9 8.4l3.7 3.6-3.7 3.6', 'logout-arrow'),
  eye:
    p('M2.7 12c2.7-4.6 6-6.9 9.3-6.9s6.6 2.3 9.3 6.9c-2.7 4.6-6 6.9-9.3 6.9S5.4 16.6 2.7 12Z') +
    c(12, 12, 3.1, 'eye-pupil fill-soft') +
    c(12, 12, 1, 'dot-fill eye-pupil'),
  search: c(10.7, 10.7, 6.7) + p('M15.7 15.7L20.8 20.8'),
  lock:
    p('M6.2 10.8h11.6v8.9c0 .5-.4.9-.9.9H7.1c-.5 0-.9-.4-.9-.9Z') +
    p('M8.7 10.8V7.9a3.3 3.3 0 0 1 6.6 0v2.9', 'shackle') +
    c(12, 15, 1.4, 'keyhole dot-fill') +
    p('M12 16v1.8', 'keyhole-stem'),
  mail:
    p('M3.8 6.4c5.4-.3 11-.3 16.4 0v11.2c-5.4.3-11 .3-16.4 0Z') +
    p('M4.3 7.2l7.7 5.9 7.7-5.9', 'mail-flap'),
  link:
    `<g class="link-a">${p('M10.4 13.6a4.2 4.2 0 0 0 6 .2l2.9-2.9a4.3 4.3 0 1 0-6.1-6.1l-1.5 1.5')}</g>` +
    `<g class="link-b">${p('M13.6 10.4a4.2 4.2 0 0 0-6-.2l-2.9 2.9a4.3 4.3 0 1 0 6.1 6.1l1.5-1.5')}</g>`,

  /* Actions */
  'arrow-right': p('M3.4 12h16.4', 'slide-x') + p('M14.4 6.2l5.8 5.8-5.8 5.8', 'slide-x'),
  'arrow-up-right': p('M5.8 18.2L18.2 5.8', 'slide-ne') + p('M9.2 5.4h9.2v9.2', 'slide-ne'),
  'chevron-left': p('M14.9 5L8 12l6.9 7', 'slide-x'),
  'chevron-right': p('M9.1 5L16 12l-6.9 7', 'slide-x'),
  'chevron-up': p('M5 14.9L12 8l7 6.9', 'slide-y'),
  'chevron-down': p('M5 9.1L12 16l7-6.9', 'slide-y'),
  check: p('M4.2 12.7l5.2 5.2L19.8 6.2', 'tick'),
  'check-circle': c(12, 12, 8.7, 'fill-soft') + p('M8 12.5l2.9 2.9 5.6-6.2', 'tick'),
  x: `<g class="x-turn">${p('M6.2 6.2l11.6 11.6')}${p('M17.8 6.2L6.2 17.8')}</g>`,
  plus: `<g class="plus-turn">${p('M12 4.8v14.4')}${p('M4.8 12h14.4')}</g>`,
  trash:
    `<g class="bin-lid">${p('M4.4 6.6h15.2')}${p('M9.6 6.4V4.7c0-.7.5-1.2 1.2-1.2h2.4c.7 0 1.2.5 1.2 1.2v1.7')}</g>` +
    p('M6.5 6.6l.8 12.3c.1.9.7 1.5 1.6 1.5h6.2c.9 0 1.5-.6 1.6-1.5l.8-12.3', 'bin') +
    p('M10.1 10.6v5.8') + p('M13.9 10.6v5.8'),
  edit:
    p('M13.9 5l5.1 5.1L10.2 19H5.1v-5.1Z', 'fill-soft') + p('M11.7 7.2l5.1 5.1'),
  upload:
    p('M12 16.2V4.8', 'upload-arrow') +
    p('M6.7 9.6L12 4.3l5.3 5.3', 'upload-arrow') +
    p('M4.5 16.6v2.5c0 .9.7 1.6 1.6 1.6h11.8c.9 0 1.6-.7 1.6-1.6v-2.5'),
  copy:
    p('M9.4 9.4c3.3-.3 6.6-.3 9.9 0v9.9c-3.3.3-6.6.3-9.9 0Z', 'copy-front fill-soft') +
    p('M5.5 15.2c-.3-3.5-.3-7 0-10.5h10.2', 'copy-back') +
    p('M12.3 14.5l2 2 3.5-3.9', 'copy-check tick'),
  grip:
    c(9, 5.8, 1.15, 'grip-dot dot-fill') + c(15, 5.8, 1.15, 'grip-dot dot-fill') +
    c(9, 12, 1.15, 'grip-dot dot-fill') + c(15, 12, 1.15, 'grip-dot dot-fill') +
    c(9, 18.2, 1.15, 'grip-dot dot-fill') + c(15, 18.2, 1.15, 'grip-dot dot-fill'),
  refresh:
    p('M19.7 12a7.7 7.7 0 1 1-2.3-5.5', 'refresh-arc') +
    p('M17.9 3.2v3.8h-3.8', 'refresh-arc'),
  eraser:
    `<g class="eraser-body">${p('M15.7 4.4l4.4 4.4-7.6 7.6H7.1l-3.2-3.2Z', 'fill-soft')}${p('M9.8 10.3l4.4 4.4')}</g>` +
    p('M4.8 20.5h15.4', 'eraser-line'),
  spinner: p('M12 3.3a8.7 8.7 0 1 1-8.5 9.5', 'spinner-arc'),

  /* Marks and objects */
  star: p('M12 3.2l2.7 5.5 6 .8-4.4 4.2 1.1 6L12 16.8l-5.4 2.9 1.1-6L3.3 9.5l6-.8Z', 'star-shape fill-soft'),
  heart: p('M12 20.4S4.2 15.5 3.4 10C2.8 6.5 5.3 4 8.2 4.2c1.7.1 3.1 1 3.8 2.4.7-1.4 2.1-2.3 3.8-2.4 2.9-.2 5.4 2.3 4.8 5.8-.8 5.5-8.6 10.4-8.6 10.4Z', 'heart-shape fill-soft'),
  bookmark: p('M7.2 3.6h9.6v16.8l-4.8-3.7-4.8 3.7Z', 'bookmark-shape fill-soft'),
  calendar:
    p('M4.6 6.4c5-.3 9.8-.3 14.8 0v13.2c-5 .3-9.8.3-14.8 0Z') +
    p('M4.6 10.4h14.8') + p('M8.3 3.6v4.2') + p('M15.7 3.6v4.2') +
    c(12, 15.2, 1.5, 'cal-dot dot-fill'),
  clock:
    c(12, 12, 8.7) +
    `<g class="clock-hands">${p('M12 7.2V12l3.4 2.1')}</g>` +
    c(12, 12, 0.9, 'dot-fill'),
  alert: c(12, 12, 8.7, 'fill-soft') + p('M12 7.4v5.8') + c(12, 16.7, 1.1, 'alert-dot dot-fill'),
  image:
    p('M4.4 5.2c5-.3 10.2-.3 15.2 0v13.6c-5 .3-10.2.3-15.2 0Z') +
    c(9, 9.5, 1.8, 'image-sun fill-soft') +
    p('M4.9 17.6l4.7-4.7 3.4 3.3 2.9-2.7 3.2 3.3'),
  camera:
    p('M3.8 8.4h3.2l1.7-2.8h6.6l1.7 2.8h3.2v10.8H3.8Z') +
    c(12, 13.6, 3.7, 'lens fill-soft') +
    c(12, 13.6, 1.1, 'dot-fill') +
    c(18.2, 10.6, 0.9, 'flash-dot dot-fill'),
  stamp:
    `<g class="stamp-head">${p('M9.6 3.6h4.8v3.9c1.9.8 3 2.3 3 4.5H6.6c0-2.2 1.1-3.7 3-4.5Z', 'fill-soft')}${p('M4.2 15.6h15.6v3.4H4.2Z', 'stamp-base')}</g>` +
    p('M3.8 21.2h16.4', 'stamp-line'),

  /* Empty states and milestone kinds */
  shelf:
    p('M6.2 19.4V8h3.8v11.4') +
    p('M10 19.4V5.8h3.8v13.6') +
    p('M16.9 19.4l2.5-10.5 3.4.9-2.5 9.6', 'shelf-lean') +
    p('M3.2 19.6h17.6', 'shelf-board'),
  hill:
    p('M2.8 20.4c4.4-5.9 8.4-8.8 12.2-8.7 2.5.1 4.6 1.4 6.2 3.5') +
    p('M13.2 11.9c0-2.9.1-5.5.2-8') +
    p('M13.4 4.1c2.1-1.1 4.3.7 7.3-.3-.4 1.5-.4 2.7 0 4.1-3 1-5.2-.8-7.3.3Z', 'flag-cloth fill-soft'),
  'page-blank':
    p('M6.4 3.4h7.8l4.2 4.2v13H6.4Z') +
    p('M14.2 3.4v4.2h4.2') +
    p('M9.3 17.6c1.8-.9 3.6.8 5.4 0', 'squiggle'),
  taped:
    p('M5 6.6c4.6-.3 9.4-.3 14 0v12.8c-4.6.3-9.4.3-14 0Z') +
    p('M8.7 4h6.6v3.6H8.7Z', 'tape fill-soft') +
    p('M8 16.8l3-3.5 2.4 2.3 2-1.9 2.4 2.7'),
  home:
    p('M3.8 11.3L12 3.9l8.2 7.4') +
    p('M6.2 9.5v10.1h11.6V9.5') +
    p('M10 19.6v-5.2h4v5.2', 'door fill-soft'),
  plane:
    `<g class="plane-body">${p('M3.2 11.5L20.8 3.9l-5 16.5-4.7-6.6-5.5 3.5.9-4.5Z', 'fill-soft')}${p('M11.1 13.8L20.8 3.9')}</g>`,
  sprout:
    p('M12 21.2v-8.6') +
    p('M12 12.8c0-3.5-2.5-5.8-6.7-5.8 0 4.2 2.5 6.2 6.7 5.8Z', 'leaf leaf-left fill-soft') +
    p('M12 10.7c0-3.3 2.3-5.4 6.3-5.4 0 4-2.3 5.8-6.3 5.4Z', 'leaf leaf-right fill-soft') +
    p('M7.6 21.3h8.8', 'sprout-ground'),

  /* Socials, contact and legal. Simple recognisable glyphs drawn
     by hand in the same line style; no brand artwork is copied. */
  instagram:
    p('M5.2 3.8c4.5-.3 9.1-.3 13.6 0 1.1.8 1.7 2 1.7 3.6v9.2c0 1.6-.6 2.8-1.7 3.6-4.5.3-9.1.3-13.6 0-1.1-.8-1.7-2-1.7-3.6V7.4c0-1.6.6-2.8 1.7-3.6Z') +
    c(12, 12, 3.9, 'insta-lens fill-soft') +
    c(12, 12, 1, 'dot-fill insta-lens') +
    c(17.3, 6.7, 1.05, 'insta-dot dot-fill'),
  github:
    p('M7.6 5.2L5.4 3.4c-.5 1.8-.4 3.5.3 5.1', 'cat-ear') +
    p('M16.4 5.2l2.2-1.8c.5 1.8.4 3.5-.3 5.1', 'cat-ear') +
    p('M12 4.6c4.3 0 7.4 3 7.4 7.1 0 3.3-2 5.6-4.7 6.5-.3.1-.5.3-.5.6v2.4', 'cat-head fill-soft') +
    p('M12 4.6c-4.3 0-7.4 3-7.4 7.1 0 3.3 2 5.6 4.7 6.5.3.1.5.3.5.6v2.4', 'cat-head') +
    c(9.2, 11.4, 0.95, 'dot-fill cat-eye') +
    c(14.8, 11.4, 0.95, 'dot-fill cat-eye') +
    p('M9.8 21.2c.7.5 1.5.7 2.2.7s1.5-.2 2.2-.7', 'cat-tail'),
  'x-social':
    `<g class="x-cross">${p('M5.4 4.2c4.4 5.2 8.8 10.4 13.2 15.6')}${p('M18.6 4.2C14.2 9.4 9.8 14.6 5.4 19.8')}${p('M5.4 4.2h3.1l9.7 15.6h-3.1', 'x-stroke')}</g>`,
  linkedin:
    p('M5.2 3.8c4.5-.3 9.1-.3 13.6 0 1.1.8 1.7 2 1.7 3.6v9.2c0 1.6-.6 2.8-1.7 3.6-4.5.3-9.1.3-13.6 0-1.1-.8-1.7-2-1.7-3.6V7.4c0-1.6.6-2.8 1.7-3.6Z') +
    c(8.1, 8, 1.05, 'in-dot dot-fill') +
    p('M8.1 11.2v6.2', 'in-stem') +
    p('M12 17.4v-6.2m0 2.6c.6-1.5 1.8-2.3 3.2-2.3 1.9 0 2.9 1.3 2.9 3.6v2.3', 'in-arch'),
  youtube:
    p('M4.6 6.2c4.9-.4 9.9-.4 14.8 0 1.4 1.6 2 3.5 2 5.8s-.6 4.2-2 5.8c-4.9.4-9.9.4-14.8 0-1.4-1.6-2-3.5-2-5.8s.6-4.2 2-5.8Z', 'yt-screen fill-soft') +
    p('M10.2 9.1l5.4 2.9-5.4 2.9Z', 'yt-play'),
  globe:
    c(12, 12, 8.7, 'globe-ball') +
    p('M3.3 12h17.4', 'globe-line') +
    p('M12 3.3c2.4 2.5 3.6 5.4 3.6 8.7s-1.2 6.2-3.6 8.7c-2.4-2.5-3.6-5.4-3.6-8.7S9.6 5.8 12 3.3Z', 'globe-meridian'),
  inbox:
    p('M4.2 13.8l2.4-8.6c.2-.7.8-1.2 1.6-1.2h7.6c.8 0 1.4.5 1.6 1.2l2.4 8.6', 'inbox-back') +
    p('M3.6 13.8h5.2l1.5 2.4h3.4l1.5-2.4h5.2v5.4c0 .9-.7 1.6-1.6 1.6H5.2c-.9 0-1.6-.7-1.6-1.6Z', 'inbox-tray fill-soft') +
    p('M8.6 8.8c2.3-.2 4.5-.2 6.8 0', 'inbox-letter'),
  'mail-open':
    p('M3.8 10.4c5.4-.3 11-.3 16.4 0v7.2c-5.4.3-11 .3-16.4 0Z') +
    p('M6.4 10.2l5.6-5.4 5.6 5.4', 'mail-open-letter') +
    p('M4.3 11.2l7.7 5.2 7.7-5.2', 'mail-flap'),
  archive:
    p('M3.8 4.6h16.4v4H3.8Z', 'archive-lid fill-soft') +
    p('M5.4 8.6v10.2c0 .8.6 1.4 1.4 1.4h10.4c.8 0 1.4-.6 1.4-1.4V8.6', 'archive-box') +
    p('M9.6 12.8h4.8', 'archive-handle'),
  reply:
    p('M9.2 5.4L4.6 10l4.6 4.6', 'reply-arrow') +
    p('M5 10h8.6c3.4 0 5.8 2.2 5.8 5.4v3.8', 'reply-curve'),
  shield:
    p('M12 3.4l6.8 2.4v5.4c0 4.7-2.8 7.9-6.8 9.4-4-1.5-6.8-4.7-6.8-9.4V5.8Z', 'shield-shape fill-soft') +
    p('M8.8 11.8l2.3 2.3 4.2-4.6', 'tick'),
  doc:
    p('M6.6 3.4h7.2l4 4v13.2H6.6Z') +
    p('M13.8 3.4v4h4', 'doc-fold') +
    p('M9.4 12h5.4M9.4 15.4h5.4', 'doc-lines'),
};
