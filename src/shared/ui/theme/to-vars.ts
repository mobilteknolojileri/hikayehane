import { TOKEN_NAMES, type ColorTokens, type TokenName } from './tokens';

/** CSS variables for NativeWind `vars()`: `--color-<name>` to an `"r g b"` triple. */
export type ColorVars = Record<`--color-${TokenName}`, string>;

const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

/**
 * Turns `#RRGGBB` into `"r g b"`, the form `rgb(var(--color-x) / <alpha-value>)`
 * needs so opacity modifiers such as `bg-primary/50` keep working.
 */
export function hexToRgbTriple(hex: string): string {
  const match = HEX.exec(hex);
  if (match === null) {
    throw new Error(`Expected a #RRGGBB hex color, got "${hex}".`);
  }
  return match
    .slice(1, 4)
    .map((pair) => String(Number.parseInt(pair, 16)))
    .join(' ');
}

export function toVars(colors: ColorTokens): ColorVars {
  const entries = TOKEN_NAMES.map((name) => {
    try {
      return [`--color-${name}`, hexToRgbTriple(colors[name])] as const;
    } catch (error) {
      throw new Error(`Token "${name}" is not a valid color.`, { cause: error });
    }
  });
  return Object.fromEntries(entries) as ColorVars;
}
