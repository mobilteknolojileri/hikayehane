// Checks a theme token file (`{ "light": {...}, "dark": {...} }`) against the
// WCAG 2 contrast pairs the app relies on (D-22, D-23), and the cover palettes
// (`src/shared/lib/cover/palettes.json`) against every token file.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SCHEMES = ['light', 'dark'];
const CATEGORIES = ['cat-original', 'cat-real', 'cat-classic', 'cat-tale'];

// Category colors sit under fixed text, so both schemes share them.
const SHARED_TOKENS = [...CATEGORIES, 'on-cat'];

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
  ...SHARED_TOKENS,
];

const TEXT = 4.5;
const NON_TEXT = 3;
const SURFACES = ['bg', 'surface', 'surface-2'];

const on = (fg, bgs, min) => bgs.map((bg) => ({ fg, bg, min }));

// `fg` is read on `bg` and needs at least `min`:1.
const CONTRAST_PAIRS = [
  ...on('text', SURFACES, TEXT),
  ...on('text-muted', SURFACES, TEXT),
  ...on('primary', ['bg'], NON_TEXT),
  ...on('outline', SURFACES, NON_TEXT),
  ...on('on-primary', ['primary'], TEXT),
  ...on('on-primary-soft', ['primary-soft'], TEXT),
  ...on('on-danger', ['danger'], TEXT),
  ...on('danger', ['bg', 'surface'], TEXT),
  ...on('on-success', ['success'], TEXT),
  ...on('on-warning', ['warning'], TEXT),
  // Status colors mark icons and dots next to text, so they need the graphics ratio.
  ...on('success', ['bg', 'surface'], NON_TEXT),
  ...on('warning', ['bg', 'surface'], NON_TEXT),
  ...on('on-cat', CATEGORIES, TEXT),
];

const HEX = /^#[0-9a-f]{6}$/i;

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// sRGB channel to linear light, per WCAG 2 relative luminance.
function linear(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  if (!HEX.test(hex)) throw new Error(`Expected #RRGGBB, got ${hex}`);
  const [r, g, b] = [1, 3, 5].map((start) => linear(parseInt(hex.slice(start, start + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio of two `#RRGGBB` colors, from 1 to 21. */
export function contrastRatio(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// Rounded down, so a failing ratio never prints as the minimum.
function formatRatio(ratio) {
  return (Math.floor(ratio * 100) / 100).toFixed(2);
}

function checkScheme(name, tokens) {
  if (!isObject(tokens)) return [`${name}: expected an object of tokens`];
  const problems = [];
  for (const token of TOKEN_NAMES) {
    if (!(token in tokens)) problems.push(`${name}: missing token "${token}"`);
  }
  for (const token of Object.keys(tokens)) {
    if (!TOKEN_NAMES.includes(token)) problems.push(`${name}: extra token "${token}"`);
  }
  for (const [token, value] of Object.entries(tokens)) {
    if (typeof value !== 'string' || !HEX.test(value)) {
      problems.push(`${name}: ${token} is ${JSON.stringify(value)}, expected #RRGGBB`);
    }
  }
  if (problems.length > 0) return problems;

  for (const { fg, bg, min } of CONTRAST_PAIRS) {
    const ratio = contrastRatio(tokens[fg], tokens[bg]);
    if (ratio < min) {
      problems.push(`${name}: ${fg} on ${bg} is ${formatRatio(ratio)}:1, needs ${min}:1`);
    }
  }
  return problems;
}

/**
 * Checks the token names, hex values, contrast pairs, and shared category
 * colors. Returns one message per problem; an empty array means the file passes.
 */
export function checkTokens(file) {
  if (!isObject(file)) return ['expected an object with "light" and "dark"'];
  const problems = [];
  for (const scheme of SCHEMES) {
    if (!(scheme in file)) problems.push(`missing scheme "${scheme}"`);
  }
  for (const scheme of Object.keys(file)) {
    if (!SCHEMES.includes(scheme)) problems.push(`extra scheme "${scheme}"`);
  }
  if (problems.length > 0) return problems;

  problems.push(...SCHEMES.flatMap((scheme) => checkScheme(scheme, file[scheme])));
  if (problems.length > 0) return problems;

  for (const token of SHARED_TOKENS) {
    const [light, dark] = SCHEMES.map((scheme) => file[scheme][token]);
    if (light.toUpperCase() !== dark.toUpperCase()) {
      problems.push(`${token} differs between schemes: ${light} / ${dark}`);
    }
  }
  return problems;
}

/** Every `tokens.json` below `dir`, sorted by path. */
export function findTokenFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name === 'tokens.json')
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

const PALETTE_CATEGORIES = ['original', 'real', 'classic', 'tale'];
export const PALETTE_KEYS = ['from', 'to', 'shade', 'accent', 'ink', 'tint', 'wash'];
const MIN_PALETTES = 4;
// A cover stop needs this much against every page background to stand out without a border.
const STOP = 1.5;
// Gradients are checked at these shares from start to end, because the
// luminance between two stops can dip below or rise above both.
const SAMPLES = [0, 0.25, 0.5, 0.75, 1];

/** The `#RRGGBB` color at share `t` from `a` to `b`, mixed per sRGB channel the way SVG does. */
function mix(a, b, t) {
  const channel = (hex, start) => parseInt(hex.slice(start, start + 2), 16);
  const parts = [1, 3, 5].map((start) =>
    Math.round(channel(a, start) * (1 - t) + channel(b, start) * t)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${parts.join('')}`.toUpperCase();
}

const percent = (t) => `${String(t * 100)}%`;

function checkPaletteShape(name, palette) {
  if (!isObject(palette)) return [`${name}: expected an object of colors`];
  const problems = [];
  for (const key of PALETTE_KEYS) {
    if (!(key in palette)) problems.push(`${name}: missing key "${key}"`);
  }
  for (const key of Object.keys(palette)) {
    if (!PALETTE_KEYS.includes(key)) problems.push(`${name}: extra key "${key}"`);
  }
  for (const [key, value] of Object.entries(palette)) {
    if (typeof value !== 'string' || !HEX.test(value)) {
      problems.push(`${name}: ${key} is ${JSON.stringify(value)}, expected #RRGGBB`);
    }
  }
  return problems;
}

/** `fg` must reach `min`:1 at every sample of the gradient from `start` to `end`. */
function checkGradient(label, fg, start, end, min) {
  const problems = [];
  for (const t of SAMPLES) {
    const ratio = contrastRatio(fg, mix(start, end, t));
    if (ratio < min) {
      problems.push(`${label} at ${percent(t)} is ${formatRatio(ratio)}:1, needs ${String(min)}:1`);
    }
  }
  return problems;
}

function checkPaletteContrast(name, palette, tokenSets) {
  const problems = checkGradient(
    `${name}: ink on from→to`,
    palette.ink,
    palette.from,
    palette.to,
    TEXT,
  );
  const onShade = contrastRatio(palette.ink, palette.shade);
  if (onShade < TEXT) {
    problems.push(`${name}: ink on shade is ${formatRatio(onShade)}:1, needs ${String(TEXT)}:1`);
  }

  for (const { name: file, tokens } of tokenSets) {
    const where = `${name} with ${file}`;
    for (const token of ['text', 'text-muted']) {
      problems.push(
        ...checkGradient(
          `${where}: dark ${token} on tint→bg`,
          tokens.dark[token],
          palette.tint,
          tokens.dark.bg,
          TEXT,
        ),
        ...checkGradient(
          `${where}: light ${token} on wash→bg`,
          tokens.light[token],
          palette.wash,
          tokens.light.bg,
          TEXT,
        ),
      );
    }
    for (const stop of ['from', 'to']) {
      for (const scheme of SCHEMES) {
        const ratio = contrastRatio(palette[stop], tokens[scheme].bg);
        if (ratio < STOP) {
          problems.push(
            `${where}: ${stop} on ${scheme} bg is ${formatRatio(ratio)}:1, needs ${String(STOP)}:1`,
          );
        }
      }
    }
  }
  return problems;
}

/**
 * Checks the cover palettes: the four categories with at least four palettes
 * each, exactly the seven colors as `#RRGGBB`, `ink` on the whole gradient and
 * on `shade`, each token file's `text` and `text-muted` from `tint` (dark) and
 * `wash` (light) down to its `bg`, and both stops clear of every `bg`.
 * `tokenSets` is a list of `{ name, tokens }` that already pass `checkTokens`.
 * Returns one message per problem; an empty array means the palettes pass.
 */
export function checkPalettes(palettes, tokenSets) {
  if (!isObject(palettes)) return ['expected an object of categories'];
  const problems = [];
  for (const category of PALETTE_CATEGORIES) {
    if (!(category in palettes)) problems.push(`missing category "${category}"`);
  }
  for (const category of Object.keys(palettes)) {
    if (!PALETTE_CATEGORIES.includes(category)) problems.push(`extra category "${category}"`);
  }
  if (problems.length > 0) return problems;

  for (const category of PALETTE_CATEGORIES) {
    const list = palettes[category];
    if (!Array.isArray(list)) {
      problems.push(`${category}: expected a list of palettes`);
      continue;
    }
    if (list.length < MIN_PALETTES) {
      problems.push(
        `${category}: expected at least ${String(MIN_PALETTES)} palettes, got ${String(list.length)}`,
      );
    }
    list.forEach((palette, index) => {
      const name = `${category}[${String(index)}]`;
      const shape = checkPaletteShape(name, palette);
      problems.push(...(shape.length > 0 ? shape : checkPaletteContrast(name, palette, tokenSets)));
    });
  }
  return problems;
}

/** Reads `palettesFile` and checks it against each token file in `tokenFiles`, named by path. */
export function checkPaletteFile(palettesFile, tokenFiles) {
  if (!existsSync(palettesFile)) return [`missing ${palettesFile}`];
  const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
  const tokenSets = tokenFiles.map((file) => ({ name: file, tokens: read(file) }));
  return checkPalettes(read(palettesFile), tokenSets);
}
