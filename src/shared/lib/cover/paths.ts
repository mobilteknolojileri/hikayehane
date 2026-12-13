// SVG path data for the figures that aren't plain SVG elements. Pure, so the
// Worker can draw the same cover.

/** Rounds to two decimals and drops a trailing zero, so paths stay short and stable. */
function n(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

export interface ArcGeometry {
  cx: number;
  cy: number;
  r: number;
  /** Degrees, clockwise from the positive x axis, as SVG's y axis points down. */
  start: number;
  /** Degrees; greater than `start` and less than `start + 360`. */
  end: number;
}

export function pointOnCircle(cx: number, cy: number, r: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  return { x: cx + r * Math.cos(radians), y: cy + r * Math.sin(radians) };
}

/** An open arc, drawn clockwise from `start` to `end`. */
export function arcPath({ cx, cy, r, start, end }: ArcGeometry): string {
  const from = pointOnCircle(cx, cy, r, start);
  const to = pointOnCircle(cx, cy, r, end);
  const large = end - start > 180 ? 1 : 0;
  return `M${n(from.x)} ${n(from.y)}A${n(r)} ${n(r)} 0 ${String(large)} 1 ${n(to.x)} ${n(to.y)}`;
}

export interface WaveGeometry {
  /** The wave's middle line. */
  y: number;
  amplitude: number;
  wavelength: number;
  /** A share of one wavelength, from 0 to 1, that shifts the wave left. */
  phase: number;
  /** The edge the area under the wave fills to. */
  toward: 'top' | 'bottom';
}

/**
 * A filled band between a sine-like wave and the top or bottom edge. Each half
 * wave is a quadratic curve; its control point sits at twice the amplitude so
 * the curve peaks at the amplitude. The wave starts and ends one wavelength
 * past the sides, so any phase covers the full width.
 */
export function wavePath(wave: WaveGeometry, width: number, height: number): string {
  const { y, amplitude, wavelength, phase, toward } = wave;
  const edge = toward === 'bottom' ? height : 0;
  const start = -wavelength - phase * wavelength;
  const half = wavelength / 2;
  let path = `M${n(start)} ${n(edge)}L${n(start)} ${n(y)}`;
  path += `Q${n(start + half / 2)} ${n(y - 2 * amplitude)} ${n(start + half)} ${n(y)}`;
  let x = start + half;
  while (x < width + wavelength) {
    x += half;
    path += `T${n(x)} ${n(y)}`;
  }
  return `${path}L${n(x)} ${n(edge)}Z`;
}

export interface BarGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

/** A rectangle with rounded corners. The radius is capped at half the shorter side. */
export function barPath({ x, y, width, height, radius }: BarGeometry): string {
  const r = Math.min(radius, width / 2, height / 2);
  const corner = (toX: number, toY: number) => `A${n(r)} ${n(r)} 0 0 1 ${n(toX)} ${n(toY)}`;
  return [
    `M${n(x + r)} ${n(y)}`,
    `H${n(x + width - r)}`,
    corner(x + width, y + r),
    `V${n(y + height - r)}`,
    corner(x + width - r, y + height),
    `H${n(x + r)}`,
    corner(x, y + height - r),
    `V${n(y + r)}`,
    corner(x + r, y),
    'Z',
  ].join('');
}
