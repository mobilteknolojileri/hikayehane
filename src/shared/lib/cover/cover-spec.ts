import { createRandom, hashSeed } from './hash';
import { paletteIndex, pickPalette, type CoverCategory, type CoverPalette } from './palette';
import { type ArcGeometry, type WaveGeometry } from './paths';
import { layoutTitle, TITLE_MARGIN } from './title';

// A cover is plain data in a square box 100 units wide: a gradient,
// a few figures, and the title. Nothing here imports React Native, so the
// Worker can draw the same cover for the share page.

export const COMPOSITIONS = ['sunrise', 'orbit', 'stack', 'tide', 'rainbow', 'signal'] as const;
export type CoverComposition = (typeof COMPOSITIONS)[number];

/** Keeps a shelf of covers cheap to draw. */
export const MAX_FIGURES = 6;

/** The palette color a figure takes. Only `shade` may sit under the title. */
export type FigureColor = 'accent' | 'shade' | 'ink';

interface FigureBase {
  color: FigureColor;
  opacity: number;
}

export interface CircleFigure extends FigureBase {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
}

export interface RingFigure extends FigureBase {
  kind: 'ring';
  cx: number;
  cy: number;
  r: number;
  width: number;
}

/** A stroked arc with round caps. */
export interface ArcFigure extends FigureBase, ArcGeometry {
  kind: 'arc';
  width: number;
}

/** A rounded rectangle. */
export interface BarFigure extends FigureBase {
  kind: 'bar';
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

export interface WaveFigure extends FigureBase, WaveGeometry {
  kind: 'wave';
}

export type CoverFigure = CircleFigure | RingFigure | ArcFigure | BarFigure | WaveFigure;

/** A full-width band of the cover. */
export interface CoverBox {
  y: number;
  height: number;
}

export interface CoverTitleLine {
  text: string;
  /** The baseline. */
  y: number;
}

export interface CoverTitle {
  /** The left edge of every line. */
  x: number;
  fontSize: number;
  lines: CoverTitleLine[];
}

/** The gradient line from `from` to `to`, as shares of the cover's width and height. */
export interface CoverGradient {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface CoverSpec {
  width: 100;
  height: 100;
  palette: CoverPalette;
  paletteIndex: number;
  composition: CoverComposition;
  gradient: CoverGradient;
  /** Back to front. */
  figures: CoverFigure[];
  /** Where the title sits. It's kept clear of `accent` and `ink` figures even when the title isn't drawn. */
  titleBox: CoverBox;
  /** Null when `withTitle` is off or the title is blank. */
  title: CoverTitle | null;
}

export interface CoverSpecInput {
  id: string;
  title: string;
  category: CoverCategory;
  withTitle: boolean;
}

const WIDTH = 100;
const HEIGHT = 100;
const LINE_HEIGHT = 1.1;
/** Cap height plus a little, in em: where a line's letters start above the baseline. */
const ASCENT = 0.75;
/** Where marks over capitals (İ, Ü, Ö) reach above the baseline, in em. */
const ACCENT_TOP = 0.95;
/** Descenders (g, ç, ş), in em. */
const DESCENT = 0.25;
/** Clear space between the title box and the art. */
const GAP = 4;
const GRADIENT_ANGLES = [120, 135, 150, 165, 195, 210, 225, 240] as const;

type TitleAt = 'top' | 'bottom';

interface Random {
  next: () => number;
  /** A number from `min` up to `max`. */
  between: (min: number, max: number) => number;
  pick: <T>(list: readonly T[]) => T;
}

function seededRandom(seed: number): Random {
  const next = createRandom(seed);
  return {
    next,
    between: (min, max) => min + next() * (max - min),
    pick: (list) => {
      const item = list[Math.floor(next() * list.length)];
      if (item === undefined) throw new Error('Cannot pick from an empty list');
      return item;
    },
  };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** What a composition knows about the cover. */
interface Canvas {
  height: number;
  titleAt: TitleAt;
  titleBox: CoverBox;
  /** The band where `accent` and `ink` figures may go, away from the title. */
  art: { top: number; bottom: number };
  /** Maps an x for a composition that leans right to the side it actually leans. */
  x: (value: number) => number;
  /** 1 when the art lies below the title, -1 when above. */
  away: 1 | -1;
  /** The cover edge away from the title. */
  far: number;
  /** The art band's edge next to the title. */
  near: number;
}

type Compose = (canvas: Canvas, random: Random) => CoverFigure[];

const circle = (cx: number, cy: number, r: number, color: FigureColor, opacity = 1) =>
  ({ kind: 'circle', cx, cy, r, color, opacity }) satisfies CircleFigure;

const ring = (cx: number, cy: number, r: number, width: number, color: FigureColor, opacity = 1) =>
  ({ kind: 'ring', cx, cy, r, width, color, opacity }) satisfies RingFigure;

/** A large, soft shade disc that sits behind the title and gives the cover depth. */
function shadeDisc(canvas: Canvas, random: Random): CircleFigure {
  const edge = canvas.titleAt === 'top' ? 0 : canvas.height;
  return circle(
    canvas.x(random.between(-12, 8)),
    edge - canvas.away * random.between(-6, 14),
    random.between(32, 46),
    'shade',
    random.between(0.4, 0.6),
  );
}

/** A sun on a sea, with a halo above it. */
const sunrise: Compose = (canvas, random) => {
  const { art, away } = canvas;
  const height = art.bottom - art.top;
  const r = clamp(height * 0.3, 7, 24);
  const halo = r + clamp(r * 0.35, 3, 7);
  const cx = canvas.x(random.between(48, 72));
  const cy =
    away === 1
      ? art.top + halo + 1 + random.between(0, Math.max(0, height * 0.12))
      : art.bottom - r - 1 - random.between(0, Math.max(0, height * 0.1));
  const horizon = cy + r * random.between(0.1, 0.35);
  const sea = {
    kind: 'wave',
    amplitude: random.between(1.5, 3),
    wavelength: random.between(26, 40),
    phase: random.next(),
    toward: 'bottom',
  } as const;
  return [
    shadeDisc(canvas, random),
    { kind: 'arc', cx, cy, r: halo, start: 180, end: 360, width: 1.4, color: 'ink', opacity: 0.55 },
    circle(cx, cy, r, 'accent'),
    { ...sea, y: horizon, color: 'shade', opacity: 0.6 },
    { ...sea, y: horizon + random.between(5, 9), phase: random.next(), color: 'shade', opacity: 1 },
  ];
};

/** A planet in a ring, with an orbit and a moon. */
const orbit: Compose = (canvas, random) => {
  const { art, away, near } = canvas;
  const height = art.bottom - art.top;
  const r = clamp(height * 0.3, 8, 26);
  const width = clamp(r * 0.22, 2.5, 6);
  const planet = clamp(r * 0.2, 2.5, 5.5);
  const reach = r + Math.max(width / 2, planet) + 1;
  const cx = canvas.x(random.between(52, 72));
  const cy = near + away * (reach + random.between(0, Math.max(0, height - 2 * reach) * 0.5));
  const outer = r + random.between(7, 11);
  const start = away === 1 ? 0 : 180;
  const planetAngle = start + random.between(25, 155);
  const moonAngle = start + random.between(20, 160);
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  return [
    circle(cx, cy, r + random.between(10, 18), 'shade', random.between(0.4, 0.55)),
    {
      kind: 'arc',
      cx,
      cy,
      r: outer,
      start,
      end: start + 180,
      width: 1,
      color: 'ink',
      opacity: 0.5,
    },
    ring(cx, cy, r, width, 'accent'),
    circle(
      cx + r * Math.cos(radians(planetAngle)),
      cy + r * Math.sin(radians(planetAngle)),
      planet,
      'ink',
    ),
    circle(
      cx + outer * Math.cos(radians(moonAngle)),
      cy + outer * Math.sin(radians(moonAngle)),
      random.between(1.6, 2.6),
      'accent',
    ),
  ];
};

/** Pills lying on top of each other, running in from one side. */
const stack: Compose = (canvas, random) => {
  const { art } = canvas;
  const height = art.bottom - art.top;
  const count = height >= 40 ? 4 : height >= 18 ? 3 : 2;
  const gap = 3.5;
  const bar = clamp((height - 4 - (count - 1) * gap) / count, 4, 13);
  const total = count * bar + (count - 1) * gap;
  const top = art.top + 2 + random.between(0, Math.max(0, height - 4 - total));
  const colors = random.pick<readonly FigureColor[]>([
    ['accent', 'ink', 'shade', 'accent'],
    ['ink', 'accent', 'accent', 'shade'],
    ['shade', 'accent', 'ink', 'accent'],
  ]);
  const bars = Array.from({ length: count }, (_, index): BarFigure => {
    const length = random.between(40, 92);
    const left = canvas.x(0) === 0;
    return {
      kind: 'bar',
      x: left ? -bar : WIDTH - length,
      y: top + index * (bar + gap),
      width: length + bar,
      height: bar,
      radius: bar / 2,
      color: colors[index] ?? 'accent',
      opacity: 1,
    };
  });
  const disc = shadeDisc(canvas, random);
  return [{ ...disc, cx: WIDTH - disc.cx }, ...bars];
};

/** Three waves under a moon. The title is always on top. */
const tide: Compose = (canvas, random) => {
  const { art } = canvas;
  const height = art.bottom - art.top;
  const scale = Math.min(1, height / 40);
  const wave = (share: number, color: FigureColor, opacity: number): WaveFigure => ({
    kind: 'wave',
    y: art.top + height * share + random.between(-2, 2) * scale,
    amplitude: random.between(2, 4) * scale + 0.8,
    wavelength: random.between(30, 52),
    phase: random.next(),
    toward: 'bottom',
    color,
    opacity,
  });
  const moon = clamp(height * 0.12, 3, 8);
  const waves = [wave(0.38, 'ink', 0.18), wave(0.6, 'accent', 1), wave(0.82, 'shade', 1)];
  const highest = waves[0]?.y ?? art.top;
  return [
    shadeDisc(canvas, random),
    circle(
      canvas.x(random.between(62, 82)),
      Math.max(art.top + moon + 1, highest - moon * 0.4),
      moon,
      'ink',
    ),
    ...waves,
  ];
};

/** A quarter disc and three bands, centered on a far corner. */
const rainbow: Compose = (canvas, random) => {
  const { art, far } = canvas;
  // A short art band still gets a full-size rainbow; bands that reach under
  // the title turn to shade there and read as tonal rings behind it.
  const reach = Math.max(art.bottom - art.top - 1, 46);
  const band = clamp(reach / 5.75, 2.5, 12);
  const core = band * 1.4;
  const gap = band * 0.45;
  const cx = canvas.x(WIDTH);
  const colors = random.pick<readonly FigureColor[]>([
    ['ink', 'shade', 'accent'],
    ['shade', 'ink', 'accent'],
    ['accent', 'ink', 'shade'],
  ]);
  const bands = colors.map((color, index) =>
    ring(cx, far, core + gap + band / 2 + index * (band + gap), band, color),
  );
  return [
    shadeDisc(canvas, random),
    circle(cx, far, core, colors[2] === 'accent' ? 'ink' : 'accent'),
    ...bands,
  ];
};

const SIGNAL_PATTERNS = [
  [0.5, 0.8, 1, 0.7, 0.4],
  [0.8, 0.45, 1, 0.6, 0.9],
  [0.35, 0.7, 0.55, 1, 0.6],
  [1, 0.6, 0.85, 0.4, 0.7],
] as const;

/** Five bars like a voice's level meter, centered on the art band. */
const signal: Compose = (canvas, random) => {
  const { art } = canvas;
  const middle = (art.top + art.bottom) / 2;
  const maxHalf = clamp((art.bottom - art.top) / 2 - 1.5, 3, 30);
  const bar = random.between(8, 10.5);
  const gap = random.between(4.5, 6.5);
  const total = 5 * bar + 4 * gap;
  const left = (WIDTH - total) / 2 + random.between(-6, 6);
  const pattern = random.pick(SIGNAL_PATTERNS);
  const inked = Math.floor(random.next() * 5);
  const bars = pattern.map((share, index): BarFigure => {
    const half = Math.max(bar / 2, maxHalf * share * random.between(0.85, 1));
    return {
      kind: 'bar',
      x: left + index * (bar + gap),
      y: middle - half,
      width: bar,
      height: half * 2,
      radius: bar / 2,
      color: index === inked ? 'ink' : 'accent',
      opacity: 1,
    };
  });
  return [
    circle(canvas.x(random.between(72, 96)), middle, random.between(28, 40), 'shade', 0.45),
    ...bars,
  ];
};

const COMPOSERS: Record<CoverComposition, Compose> = {
  sunrise,
  orbit,
  stack,
  tide,
  rainbow,
  signal,
};

/** Every angle from `start` up to `end` that is `target` plus a whole number of turns. */
function includesAngle(start: number, end: number, target: number): boolean {
  return (((target - start) % 360) + 360) % 360 <= end - start;
}

/** The figure's vertical extent, which is all the title box check needs. */
export function figureBounds(figure: CoverFigure, height: number): { top: number; bottom: number } {
  switch (figure.kind) {
    case 'circle':
      return { top: figure.cy - figure.r, bottom: figure.cy + figure.r };
    case 'ring':
      return {
        top: figure.cy - figure.r - figure.width / 2,
        bottom: figure.cy + figure.r + figure.width / 2,
      };
    case 'arc': {
      const { cy, r, start, end, width } = figure;
      const sin = (degrees: number) => cy + r * Math.sin((degrees * Math.PI) / 180);
      const ys = [sin(start), sin(end)];
      if (includesAngle(start, end, 270)) ys.push(cy - r);
      if (includesAngle(start, end, 90)) ys.push(cy + r);
      return { top: Math.min(...ys) - width / 2, bottom: Math.max(...ys) + width / 2 };
    }
    case 'bar':
      return { top: figure.y, bottom: figure.y + figure.height };
    case 'wave':
      return figure.toward === 'bottom'
        ? { top: figure.y - figure.amplitude, bottom: height }
        : { top: 0, bottom: figure.y + figure.amplitude };
  }
}

/** Turns any figure but shade that reaches into the title box into shade, so the title stays readable. */
function clearTitleBox(figures: CoverFigure[], box: CoverBox, height: number): CoverFigure[] {
  if (box.height === 0) return figures;
  return figures.map((figure) => {
    if (figure.color === 'shade') return figure;
    const { top, bottom } = figureBounds(figure, height);
    return top < box.y + box.height && box.y < bottom ? { ...figure, color: 'shade' } : figure;
  });
}

function placeTitle(
  input: CoverSpecInput,
  height: number,
  titleAt: TitleAt,
): { box: CoverBox; title: CoverTitle | null } {
  const layout = layoutTitle(input.title);
  if (layout === null) return { box: { y: 0, height: 0 }, title: null };

  const { fontSize, lines } = layout;
  const step = fontSize * LINE_HEIGHT;
  const span = (lines.length - 1) * step;
  const first =
    titleAt === 'top'
      ? TITLE_MARGIN + fontSize * ASCENT
      : height - TITLE_MARGIN - fontSize * DESCENT - span;
  const box =
    titleAt === 'top'
      ? { y: 0, height: first + span + fontSize * DESCENT }
      : { y: first - fontSize * ACCENT_TOP, height: height - first + fontSize * ACCENT_TOP };
  const title = {
    x: TITLE_MARGIN,
    fontSize,
    lines: lines.map((text, index) => ({ text, y: first + index * step })),
  };
  return { box, title: input.withTitle ? title : null };
}

function gradientLine(degrees: number): CoverGradient {
  // CSS angles: 180 runs top to bottom.
  const radians = (degrees * Math.PI) / 180;
  const dx = Math.sin(radians) / 2;
  const dy = -Math.cos(radians) / 2;
  return { x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy };
}

/**
 * The cover for a story. The id seeds the palette (within the category), the
 * composition, and every figure's place, size, and turn, so a story always
 * gets the same cover and the art is the same with or without the title.
 */
export function coverSpec(input: CoverSpecInput): CoverSpec {
  const seed = hashSeed(input.id);
  const random = seededRandom(seed);
  // Upper bits, so the composition varies apart from the palette's `seed % count`.
  const composition = COMPOSITIONS[(seed >>> 12) % COMPOSITIONS.length] ?? 'sunrise';
  const titleAt: TitleAt = composition === 'tide' || random.next() < 0.5 ? 'top' : 'bottom';
  const leansRight = random.next() < 0.5;
  const gradient = gradientLine(random.pick(GRADIENT_ANGLES));
  const height = HEIGHT;
  const { box, title } = placeTitle(input, height, titleAt);

  const art =
    box.height === 0
      ? { top: 0, bottom: height }
      : titleAt === 'top'
        ? { top: box.y + box.height + GAP, bottom: height }
        : { top: 0, bottom: box.y - GAP };
  const away = titleAt === 'top' ? 1 : -1;
  const canvas: Canvas = {
    height,
    titleAt,
    titleBox: box,
    art,
    x: (value) => (leansRight ? value : WIDTH - value),
    away,
    far: away === 1 ? height : 0,
    near: away === 1 ? art.top : art.bottom,
  };
  const figures = clearTitleBox(COMPOSERS[composition](canvas, random), box, height);

  return {
    width: WIDTH,
    height: HEIGHT,
    palette: pickPalette(input.category, input.id),
    paletteIndex: paletteIndex(input.category, input.id),
    composition,
    gradient,
    figures: figures.slice(0, MAX_FIGURES),
    titleBox: box,
    title,
  };
}
