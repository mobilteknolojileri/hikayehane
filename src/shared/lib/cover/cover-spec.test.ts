import { pickPalette, type CoverCategory } from './palette';
import {
  COMPOSITIONS,
  coverSpec,
  figureBounds,
  MAX_FIGURES,
  type CoverSpecInput,
} from './cover-spec';
import { lineCapacity, MAX_TITLE_LINES } from './title';

const BASE: CoverSpecInput = {
  id: 'fenercinin-son-gecesi',
  title: 'Fenercinin Son Gecesi',
  category: 'original',
  withTitle: true,
};

const CATEGORIES: readonly CoverCategory[] = ['original', 'real', 'classic', 'tale'];
const TITLES = [
  'Kışlık Ev',
  'Üç Elma, Bir Yol',
  'Bulutları Sayan Çoban Kız',
  'Pazar Sabahları Babamla Balığa Çıktığımız Mavi Kayığın Son Yolculuğu',
  'a'.repeat(40),
];

/** 200 inputs across categories and title lengths. */
function sampleInputs(): CoverSpecInput[] {
  return Array.from({ length: 200 }, (_, index) => ({
    id: `story-${String(index)}`,
    title: TITLES[index % TITLES.length] ?? '',
    category: CATEGORIES[index % CATEGORIES.length] ?? 'original',
    withTitle: true,
  }));
}

function overlaps(a: { top: number; bottom: number }, b: { top: number; bottom: number }) {
  return a.top < b.bottom && b.top < a.bottom;
}

describe('coverSpec', () => {
  it('gives an equal spec for the same input', () => {
    expect(coverSpec(BASE)).toEqual(coverSpec({ ...BASE }));
  });

  it('uses the palette picked for the id', () => {
    expect(coverSpec(BASE).palette).toBe(pickPalette(BASE.category, BASE.id));
  });

  it('gives at least 20 palette and composition pairs for 100 ids in one category', () => {
    const pairs = new Set(
      Array.from({ length: 100 }, (_, index) => {
        const spec = coverSpec({ ...BASE, id: `story-${String(index)}` });
        return `${String(spec.paletteIndex)}:${spec.composition}`;
      }),
    );
    expect(pairs.size).toBeGreaterThanOrEqual(20);
  });

  it('uses every composition', () => {
    const used = new Set(sampleInputs().map((input) => coverSpec(input).composition));
    expect([...used].sort()).toEqual([...COMPOSITIONS].sort());
  });

  it('draws at most six figures', () => {
    expect(MAX_FIGURES).toBe(6);
    for (const input of sampleInputs()) {
      const { figures } = coverSpec(input);
      expect(figures.length).toBeGreaterThan(0);
      expect(figures.length).toBeLessThanOrEqual(MAX_FIGURES);
    }
  });

  it('keeps every figure but shade out of the title box', () => {
    for (const input of sampleInputs()) {
      const { figures, titleBox } = coverSpec(input);
      const box = { top: titleBox.y, bottom: titleBox.y + titleBox.height };
      for (const figure of figures) {
        if (figure.color !== 'shade') expect(overlaps(figureBounds(figure, 100), box)).toBe(false);
      }
    }
  });

  it('keeps the same art with and without the title', () => {
    for (const input of sampleInputs().slice(0, 40)) {
      const withTitle = coverSpec(input);
      const without = coverSpec({ ...input, withTitle: false });
      expect(without.figures).toEqual(withTitle.figures);
      expect(without.title).toBeNull();
      expect(withTitle.title).not.toBeNull();
    }
  });

  it('puts the title inside its box and inside the cover', () => {
    for (const input of sampleInputs()) {
      const { title, titleBox, height } = coverSpec(input);
      expect(titleBox.y).toBeGreaterThanOrEqual(0);
      expect(titleBox.y + titleBox.height).toBeLessThanOrEqual(height);
      if (title === null) continue;
      expect(title.lines.length).toBeLessThanOrEqual(MAX_TITLE_LINES);
      for (const line of title.lines) {
        expect(Array.from(line.text).length).toBeLessThanOrEqual(lineCapacity(title.fontSize));
        expect(line.y - title.fontSize * 0.75).toBeGreaterThanOrEqual(titleBox.y);
        expect(line.y + title.fontSize * 0.25).toBeLessThanOrEqual(titleBox.y + titleBox.height);
      }
    }
  });

  it('is a 100-unit square', () => {
    expect(coverSpec(BASE)).toMatchObject({ width: 100, height: 100 });
  });

  it('gives no title for a blank title and leaves the art whole', () => {
    const spec = coverSpec({ ...BASE, title: '   ' });
    expect(spec.title).toBeNull();
    expect(spec.titleBox.height).toBe(0);
  });

  it('points the gradient through the middle of the cover', () => {
    for (const input of sampleInputs().slice(0, 20)) {
      const { x1, y1, x2, y2 } = coverSpec(input).gradient;
      expect((x1 + x2) / 2).toBeCloseTo(0.5);
      expect((y1 + y2) / 2).toBeCloseTo(0.5);
    }
  });

  it('draws the eight sample stories differently', () => {
    const ids = [
      ['fenercinin-son-gecesi', 'original'],
      ['tuz-ve-ruzgar', 'original'],
      ['otogarda-bir-sabah', 'real'],
      ['mavi-kayigin-son-yolculugu', 'real'],
      ['eski-konagin-anahtari', 'classic'],
      ['kislik-ev', 'classic'],
      ['uc-elma-bir-yol', 'tale'],
      ['bulutlari-sayan-coban-kiz', 'tale'],
    ] as const;
    const looks = new Set(
      ids.map(([id, category]) => {
        const spec = coverSpec({ ...BASE, id, category });
        return `${category}:${String(spec.paletteIndex)}:${spec.composition}`;
      }),
    );
    expect(looks.size).toBe(ids.length);
  });
});

describe('figureBounds', () => {
  it('measures a circle, a ring, and a bar', () => {
    expect(
      figureBounds({ kind: 'circle', cx: 50, cy: 40, r: 10, color: 'accent', opacity: 1 }, 100),
    ).toEqual({ top: 30, bottom: 50 });
    expect(
      figureBounds(
        { kind: 'ring', cx: 50, cy: 40, r: 10, width: 4, color: 'ink', opacity: 1 },
        100,
      ),
    ).toEqual({ top: 28, bottom: 52 });
    expect(
      figureBounds(
        { kind: 'bar', x: 0, y: 20, width: 30, height: 8, radius: 4, color: 'ink', opacity: 1 },
        100,
      ),
    ).toEqual({ top: 20, bottom: 28 });
  });

  it('measures only the drawn part of an arc', () => {
    const bounds = figureBounds(
      {
        kind: 'arc',
        cx: 50,
        cy: 50,
        r: 20,
        width: 2,
        start: 0,
        end: 180,
        color: 'ink',
        opacity: 1,
      },
      100,
    );
    expect(bounds.top).toBeCloseTo(49);
    expect(bounds.bottom).toBeCloseTo(71);
  });

  it('runs a wave to the edge it fills toward', () => {
    const wave = {
      kind: 'wave',
      y: 60,
      amplitude: 3,
      wavelength: 30,
      phase: 0,
      color: 'shade',
      opacity: 1,
    } as const;
    expect(figureBounds({ ...wave, toward: 'bottom' }, 100)).toEqual({ top: 57, bottom: 100 });
    expect(figureBounds({ ...wave, toward: 'top' }, 100)).toEqual({ top: 0, bottom: 63 });
  });
});
