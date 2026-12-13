import { hashSeed } from './hash';
import { COVER_CATEGORIES, PALETTES, pickPalette } from './palette';

const KEYS = ['accent', 'from', 'ink', 'shade', 'tint', 'to', 'wash'];
const HEX = /^#[0-9A-F]{6}$/;

describe('PALETTES', () => {
  it('has at least four palettes for every category', () => {
    for (const category of COVER_CATEGORIES) {
      expect(PALETTES[category].length).toBeGreaterThanOrEqual(4);
    }
  });

  it('gives every palette exactly the seven colors as #RRGGBB', () => {
    for (const category of COVER_CATEGORIES) {
      for (const palette of PALETTES[category]) {
        expect(Object.keys(palette).sort()).toEqual(KEYS);
        for (const color of Object.values(palette)) expect(color).toMatch(HEX);
      }
    }
  });
});

describe('pickPalette', () => {
  it('picks the same palette for the same seed', () => {
    expect(pickPalette('tale', 'uc-elma-bir-yol')).toBe(pickPalette('tale', 'uc-elma-bir-yol'));
  });

  it('picks by the seed hash', () => {
    const seed = 'kislik-ev';
    const list = PALETTES.classic;
    expect(pickPalette('classic', seed)).toBe(list[hashSeed(seed) % list.length]);
  });

  it('reaches every palette of a category with 200 ids', () => {
    for (const category of COVER_CATEGORIES) {
      const picked = new Set(
        Array.from({ length: 200 }, (_, index) => pickPalette(category, `story-${String(index)}`)),
      );
      expect(picked.size).toBe(PALETTES[category].length);
    }
  });
});
