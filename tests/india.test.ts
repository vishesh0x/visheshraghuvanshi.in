import { describe, expect, it } from 'vitest';
import { indiaTiles } from '../src/lib/india';
import { PLACE_MOTIFS } from '../src/lib/motifs';

// The labels as the owner wrote them, with some spelling variants.
const LABELS = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman & Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman & Diu', 'Delhi', 'Jammu & Kashmir', 'Ladakh',
  'Lakshadweep', 'Puducherry',
];
const ladder = LABELS.map((label) => ({ label, done: label === 'Goa' }));

describe('tile map of India', () => {
  it('gives each of the 36 places its own square', () => {
    const tiles = indiaTiles(ladder)!;
    expect(tiles).toHaveLength(36);
    expect(new Set(tiles.map((tile) => `${tile.col},${tile.row}`)).size).toBe(36);
    expect(new Set(tiles.map((tile) => tile.code)).size).toBe(36);
    expect(tiles.filter((tile) => tile.done).map((tile) => tile.name)).toEqual(['Goa']);
  });

  it('has a stamp picture for each place', () => {
    for (const tile of indiaTiles(ladder)!) expect(PLACE_MOTIFS[tile.code], tile.name).toBeDefined();
  });

  it('gives no map when a place is missing or the dream is about something else', () => {
    expect(indiaTiles(ladder.slice(1))).toBeNull();
    expect(indiaTiles([{ label: 'Buy shoes', done: true }])).toBeNull();
    expect(indiaTiles([])).toBeNull();
  });
});
