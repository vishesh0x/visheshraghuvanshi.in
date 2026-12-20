import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, DEMO_SETTINGS } from '../src/lib/settings';
import { validateSettings } from '../src/lib/validation';

// These strings are personal text. Default and sample settings must not
// contain the strings.
const PERSONAL_STRINGS = [
  ['Vis', 'hesh'].join(''),
  ['Ind', 'ore'].join(''),
  ['Ind', 'ia'].join(''),
  ['Asia', 'Kolkata'].join('/'),
  ['I', 'ST'].join(''),
  ['.', 'cv'].join(''),
  ['anno', 'tated'].join(''),
  ['the person, not the ', 'CV'].join(''),
];

describe('generic settings', () => {
  it('uses empty location and time zone values by default', () => {
    expect(DEFAULT_SETTINGS.location).toBe('');
    expect(DEFAULT_SETTINGS.time_zone).toBe('');
    expect(DEFAULT_SETTINGS.hero_suffix).toBe('notes.');
  });

  it('uses generic sample location and time zone values', () => {
    expect(DEMO_SETTINGS.location).toBe('Sample City');
    expect(DEMO_SETTINGS.time_zone).toBe('UTC');
    expect(DEMO_SETTINGS.hero_suffix).toBe('notes.');
  });

  it('has no personal strings in default or sample settings', () => {
    const text = JSON.stringify([DEFAULT_SETTINGS, DEMO_SETTINGS]);
    for (const value of PERSONAL_STRINGS) {
      expect(text).not.toContain(value);
    }
  });

  it('accepts a valid time zone', () => {
    const result = validateSettings({ time_zone: 'Europe/London' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.time_zone).toBe('Europe/London');
    }
  });

  it('accepts an empty time zone', () => {
    const result = validateSettings({ time_zone: '' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.time_zone).toBe('');
    }
  });

  it('rejects an invalid time zone', () => {
    const result = validateSettings({ time_zone: 'Not/AZone' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(' ')).toContain('time_zone');
    }
  });

  it('accepts location and hero suffix values', () => {
    const result = validateSettings({
      location: 'Sample City',
      hero_suffix: 'notes.',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.location).toBe('Sample City');
      expect(result.data.hero_suffix).toBe('notes.');
    }
  });
});
