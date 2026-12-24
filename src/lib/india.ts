/**
 * A tile map of India: 1 square for each of the 28 states and 8 union
 * territories. Each square is near its real place, but all have 1 size,
 * so Goa is as easy to see as Rajasthan. The steps of a dream fill the map.
 */
import type { LadderStep, LifeItem } from './types';

export interface IndiaTile {
  code: string;
  name: string;
  /** Column 1 is the west, row 1 is the north. */
  col: number;
  row: number;
  done: boolean;
}

const TILES: readonly [code: string, name: string, col: number, row: number][] = [
  ['JK', 'Jammu and Kashmir', 2, 1], ['LA', 'Ladakh', 3, 1],
  ['PB', 'Punjab', 2, 2], ['HP', 'Himachal Pradesh', 3, 2],
  ['CH', 'Chandigarh', 2, 3], ['HR', 'Haryana', 3, 3], ['UK', 'Uttarakhand', 4, 3], ['SK', 'Sikkim', 6, 3], ['AR', 'Arunachal Pradesh', 9, 3],
  ['RJ', 'Rajasthan', 2, 4], ['DL', 'Delhi', 3, 4], ['UP', 'Uttar Pradesh', 4, 4], ['BR', 'Bihar', 5, 4], ['WB', 'West Bengal', 6, 4], ['ML', 'Meghalaya', 7, 4], ['AS', 'Assam', 8, 4], ['NL', 'Nagaland', 9, 4],
  ['GJ', 'Gujarat', 2, 5], ['MP', 'Madhya Pradesh', 3, 5], ['CG', 'Chhattisgarh', 4, 5], ['JH', 'Jharkhand', 5, 5], ['TR', 'Tripura', 7, 5], ['MZ', 'Mizoram', 8, 5], ['MN', 'Manipur', 9, 5],
  ['DN', 'Dadra and Nagar Haveli and Daman and Diu', 2, 6], ['MH', 'Maharashtra', 3, 6], ['TS', 'Telangana', 4, 6], ['OD', 'Odisha', 5, 6],
  ['GA', 'Goa', 2, 7], ['KA', 'Karnataka', 3, 7], ['AP', 'Andhra Pradesh', 4, 7],
  ['LD', 'Lakshadweep', 1, 8], ['KL', 'Kerala', 3, 8], ['TN', 'Tamil Nadu', 4, 8], ['PY', 'Puducherry', 5, 8], ['AN', 'Andaman and Nicobar', 8, 8],
];

/** "Andaman & Nicobar Islands" and "andaman and nicobar" give the same key. */
function placeKey(label: string): string {
  return label
    .toLowerCase()
    .replaceAll('&', ' and ')
    .replace(/[^a-z ]/g, ' ')
    .replace(/\b(the|islands?|nct of|union territory of|state of)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The map of a dream, or null if its steps do not name all 36 places. */
export function indiaTiles(ladder: LadderStep[]): IndiaTile[] | null {
  const steps = new Map(ladder.map((step) => [placeKey(step.label), step.done]));
  const tiles: IndiaTile[] = [];
  for (const [code, name, col, row] of TILES) {
    const done = steps.get(placeKey(name));
    if (done === undefined) return null;
    tiles.push({ code, name, col, row, done });
  }
  return tiles;
}

/** The first dream that fills the map. */
export function findIndiaDream(items: LifeItem[]): { item: LifeItem; tiles: IndiaTile[] } | null {
  for (const item of items) {
    const tiles = indiaTiles(item.ladder);
    if (tiles) return { item, tiles };
  }
  return null;
}
