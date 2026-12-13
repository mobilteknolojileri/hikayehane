import tokens from './tokens.json';

/** Semantic color names. Each becomes a Tailwind color (`bg-surface-2`) and a `--color-<name>` variable. */
export const TOKEN_NAMES = [
  'bg',
  'surface',
  'surface-2',
  'text',
  'text-muted',
  'primary',
  'on-primary',
  'primary-soft',
  'on-primary-soft',
  'outline',
  'border',
  'danger',
  'on-danger',
  'success',
  'on-success',
  'warning',
  'on-warning',
  'cat-original',
  'cat-real',
  'cat-classic',
  'cat-tale',
  'on-cat',
] as const;

export type TokenName = (typeof TOKEN_NAMES)[number];

export type ColorScheme = 'light' | 'dark';

/** One scheme's colors as `#RRGGBB` hex. */
export type ColorTokens = Readonly<Record<TokenName, string>>;

/** A light and a dark color set, in the shape of `tokens.json`. */
export type TokenSet = Readonly<Record<ColorScheme, ColorTokens>>;

export const defaultTokens: TokenSet = tokens;
