/**
 * Tests for the Hallmark audit fixes.
 *
 * The tests cover sample seed dates, count grammar, book
 * cloth colours, and token contrast. The contrast test reads
 * token values from src/styles/global.css. Token names:
 * --field-edge, --surface, --focus, --focus-on-panel, --paper,
 * and --panel.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

// site.ts reads bindings from cloudflare:workers. The test
// gives an empty binding object. The helpers under test do
// not use the bindings.
vi.mock('cloudflare:workers', () => ({ env: {} }));

import { demoImages, demoSketches, SAMPLE_PALETTE } from '../src/lib/seed';
import { CLOTH_COLOURS, clothColour, clothTextColour, countLabel } from '../src/lib/site';

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((index) => {
    const channel = parseInt(value.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(first: string, second: string): number {
  const a = luminance(first);
  const b = luminance(second);
  const [light, dark] = a > b ? [a, b] : [b, a];
  return (light + 0.05) / (dark + 0.05);
}

describe('sample seed dates', () => {
  it('computes sketch dates at call time, not at module load', () => {
    const sketches = demoSketches();
    expect(sketches).toHaveLength(3);
    const expectedDaysAgo = [12, 30, 55];
    sketches.forEach((sketch, index) => {
      expect(sketch.drawn_date.startsWith('1969')).toBe(false);
      expect(sketch.drawn_date.startsWith('1970')).toBe(false);
      const drawn = new Date(`${sketch.drawn_date}T00:00:00Z`).getTime();
      const daysAgo = (Date.now() - drawn) / (24 * 60 * 60 * 1000);
      expect(Math.abs(daysAgo - expectedDaysAgo[index])).toBeLessThan(2);
    });
  });

  it('uses palette grounds in sample images', () => {
    const palette = new Set(
      Object.values(SAMPLE_PALETTE).map((colour) => colour.toUpperCase()),
    );
    const svgs = [
      ...demoSketches().map((sketch) => sketch.svg),
      ...Object.values(demoImages()).map((image) => image.svg),
    ];
    for (const svg of svgs) {
      const colours = svg.match(/#[0-9A-Fa-f]{6}/g) ?? [];
      expect(colours.length).toBeGreaterThan(0);
      for (const colour of colours) {
        expect(palette.has(colour.toUpperCase())).toBe(true);
      }
    }
  });
});

describe('count grammar', () => {
  it('gives the singular form for a count of 1', () => {
    expect(countLabel(1, 'book', 'books')).toBe('1 book');
    expect(countLabel(1, 'unread message', 'unread messages')).toBe(
      '1 unread message',
    );
    expect(countLabel(1, 'entry', 'entries')).toBe('1 entry');
  });

  it('gives the plural form for other counts', () => {
    expect(countLabel(0, 'book', 'books')).toBe('0 books');
    expect(countLabel(2, 'dream', 'dreams')).toBe('2 dreams');
    expect(countLabel(5, 'drawing')).toBe('5 drawings');
  });
});

describe('book cloth colours', () => {
  const allowed = new Set([
    '#B92256',
    '#FFCD4A',
    '#2F55B8',
    '#F6C9DC',
    '#BFD6F2',
    '#14204F',
  ]);

  it('uses palette colours only', () => {
    for (const cloth of CLOTH_COLOURS) {
      expect(allowed.has(cloth.background.toUpperCase())).toBe(true);
    }
  });

  it('gives readable text on each cloth colour', () => {
    for (const cloth of CLOTH_COLOURS) {
      expect(contrastRatio(cloth.background, cloth.text)).toBeGreaterThanOrEqual(4.5);
      expect(clothTextColour(cloth.background)).toBe(cloth.text);
    }
  });

  it('selects a cloth colour from the title', () => {
    const colour = clothColour('A Sample Title');
    expect(allowed.has(colour.toUpperCase())).toBe(true);
    expect(clothColour('A Sample Title')).toBe(colour);
  });
});

/**
 * Read token values from global.css.
 *
 * The light theme tokens sit in the :root block and in plain
 * rules. The dark theme tokens sit in rules with the dark
 * theme selector. A token value can be a var() reference to
 * a second token in the same theme.
 */
function readTokens(): { light: Map<string, string>; dark: Map<string, string> } {
  const css = readFileSync(
    new URL('../src/styles/global.css', import.meta.url),
    'utf8',
  );
  const light = new Map<string, string>();
  const dark = new Map<string, string>();
  for (const chunk of css.split('}')) {
    const isDark = chunk.includes("data-theme='dark'") || chunk.includes('data-theme="dark"');
    const target = isDark ? dark : light;
    for (const match of chunk.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
      target.set(match[1], match[2].trim());
    }
  }
  return { light, dark };
}

function tokenHex(
  tokens: Map<string, string>,
  fallback: Map<string, string>,
  name: string,
): string | null {
  let value = tokens.get(name) ?? fallback.get(name);
  for (let depth = 0; depth < 5 && value; depth += 1) {
    const reference = value.match(/^var\((--[a-z0-9-]+)\)$/);
    if (!reference) break;
    value = tokens.get(reference[1]) ?? fallback.get(reference[1]);
  }
  if (!value) return null;
  const hex = value.match(/^#([0-9a-fA-F]{6})$/);
  return hex ? `#${hex[1]}` : null;
}

describe('token contrast', () => {
  const { light, dark } = readTokens();

  it('gives field edges 3 to 1 contrast or more', () => {
    for (const [theme, tokens] of [
      ['light', light],
      ['dark', dark],
    ] as const) {
      const edge = tokenHex(tokens, light, '--field-edge');
      const surface = tokenHex(tokens, light, '--surface');
      expect(edge, `--field-edge in the ${theme} theme`).not.toBeNull();
      expect(surface, `--surface in the ${theme} theme`).not.toBeNull();
      expect(contrastRatio(edge!, surface!)).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives the focus ring 3 to 1 contrast or more on paper', () => {
    for (const [theme, tokens] of [
      ['light', light],
      ['dark', dark],
    ] as const) {
      const focus = tokenHex(tokens, light, '--focus');
      const paper = tokenHex(tokens, light, '--background');
      expect(focus, `--focus in the ${theme} theme`).not.toBeNull();
      expect(paper, `--background in the ${theme} theme`).not.toBeNull();
      expect(contrastRatio(focus!, paper!)).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives text on each sky colour 7 to 1 contrast', () => {
    for (const name of ['sun', 'sky', 'blush']) {
      expect(contrastRatio(tokenHex(light, light, `--${name}`)!, tokenHex(light, light, '--on-tone')!), name).toBeGreaterThanOrEqual(7);
    }
  });

  it('gives each text colour 4.5 to 1 contrast on each ground, in both themes', () => {
    for (const tokens of [light, dark]) {
      for (const text of ['text', 'text-soft', 'muted', 'accent', 'success', 'warning', 'danger']) {
        for (const ground of ['background', 'surface', 'raised']) {
          expect(contrastRatio(tokenHex(tokens, light, `--${text}`)!, tokenHex(tokens, light, `--${ground}`)!), `${text} on ${ground}`).toBeGreaterThanOrEqual(4.5);
        }
      }
      expect(contrastRatio(tokenHex(tokens, light, '--on-accent')!, tokenHex(tokens, light, '--accent')!)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(tokenHex(tokens, light, '--panel-text')!, tokenHex(tokens, light, '--panel')!)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('gives the footer focus ring 3 to 1 contrast or more', () => {
    for (const [theme, tokens] of [
      ['light', light],
      ['dark', dark],
    ] as const) {
      const focus = tokenHex(tokens, light, '--focus-on-panel');
      // The footer background token is --panel in each
      // theme. The fallback is the light ink value. The dark
      // theme --ink value is light, so --ink is not a safe
      // fallback for the footer background.
      const footer = tokenHex(tokens, light, '--panel') ?? '#14204F';
      expect(focus, `--focus-on-panel in the ${theme} theme`).not.toBeNull();
      expect(contrastRatio(focus!, footer)).toBeGreaterThanOrEqual(3);
    }
  });
});
