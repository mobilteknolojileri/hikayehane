import { pickPalette } from './palette';
import { coverSpec } from './cover-spec';
import { coverTint } from './tint';

const story = { id: 'otogarda-bir-sabah', category: 'real' } as const;

describe('coverTint', () => {
  it('gives the tint in dark and the wash in light', () => {
    const palette = pickPalette(story.category, story.id);
    expect(coverTint(story, 'dark')).toBe(palette.tint);
    expect(coverTint(story, 'light')).toBe(palette.wash);
  });

  it('comes from the same palette as the cover', () => {
    const spec = coverSpec({
      ...story,
      title: 'Otogarda Bir Sabah',
      withTitle: true,
    });
    expect(coverTint(story, 'dark')).toBe(spec.palette.tint);
    expect(coverTint(story, 'light')).toBe(spec.palette.wash);
  });
});
