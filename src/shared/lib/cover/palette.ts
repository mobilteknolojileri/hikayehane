import { hashSeed } from './hash';
import palettes from './palettes.json';

export const COVER_CATEGORIES = ['original', 'real', 'classic', 'tale'] as const;

/** A story category, as the cover sees it. */
export type CoverCategory = (typeof COVER_CATEGORIES)[number];

/**
 * The colors of one cover. `scripts/contrast.mjs` checks every palette:
 * `ink` reads on the gradient from `from` to `to` and on `shade`; `tint` (dark)
 * and `wash` (light) carry each scheme's `text` and `text-muted`.
 */
export interface CoverPalette {
  from: string;
  to: string;
  /** A tonal layer that `ink` stays readable on. */
  shade: string;
  /** The pop color. It never sits under the title. */
  accent: string;
  /** The title color. */
  ink: string;
  /** A dark surface behind the cover in the dark scheme. */
  tint: string;
  /** A light surface behind the cover in the light scheme. */
  wash: string;
}

/**
 * Cover palettes by category. The order is part of every story's look, so
 * adding, removing, or moving a palette re-skins stories.
 */
export const PALETTES: Readonly<Record<CoverCategory, readonly CoverPalette[]>> = palettes;

/** The index into `PALETTES[category]` for a seed. */
export function paletteIndex(category: CoverCategory, seed: string): number {
  return hashSeed(seed) % PALETTES[category].length;
}

/** The palette a seed, usually a story id, gets in its category. */
export function pickPalette(category: CoverCategory, seed: string): CoverPalette {
  const list = PALETTES[category];
  const palette = list[paletteIndex(category, seed)];
  if (palette === undefined) throw new Error(`No cover palette for category "${category}"`);
  return palette;
}
