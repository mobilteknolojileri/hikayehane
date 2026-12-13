import { pickPalette, type CoverCategory } from './palette';

/**
 * The surface color behind a story's cover: the palette's dark `tint` in the
 * dark scheme and its light `wash` in the light one. The scheme's `text` and
 * `text-muted` read straight on it.
 */
export function coverTint(
  story: { id: string; category: CoverCategory },
  scheme: 'light' | 'dark',
): string {
  const palette = pickPalette(story.category, story.id);
  return scheme === 'dark' ? palette.tint : palette.wash;
}
