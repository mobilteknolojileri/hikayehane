import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, test } from 'node:test';

import {
  checkPaletteFile,
  checkPalettes,
  checkTokens,
  contrastRatio,
  findTokenFiles,
  TOKEN_NAMES,
} from './contrast.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const PALETTES_FILE = 'src/shared/lib/cover/palettes.json';

// Every checked pair passes at 21:1: black on the light fills, white on the dark ones.
function scheme(ink, paper) {
  return {
    bg: paper,
    surface: paper,
    'surface-2': paper,
    text: ink,
    'text-muted': ink,
    primary: ink,
    'on-primary': paper,
    'primary-soft': paper,
    'on-primary-soft': ink,
    outline: ink,
    border: ink,
    danger: ink,
    'on-danger': paper,
    success: ink,
    'on-success': paper,
    warning: ink,
    'on-warning': paper,
    'cat-original': '#000000',
    'cat-real': '#000000',
    'cat-classic': '#000000',
    'cat-tale': '#000000',
    'on-cat': '#FFFFFF',
  };
}

function validTokens() {
  return { light: scheme('#000000', '#FFFFFF'), dark: scheme('#FFFFFF', '#000000') };
}

const dirs = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('contrastRatio', () => {
  test('black on white is 21', () => {
    assert.equal(contrastRatio('#000000', '#FFFFFF'), 21);
  });

  test('the order of the colors does not matter', () => {
    assert.equal(contrastRatio('#14595C', '#FAF5EC'), contrastRatio('#FAF5EC', '#14595C'));
  });

  test('a color on itself is 1', () => {
    assert.equal(contrastRatio('#7FCFC9', '#7fcfc9'), 1);
  });

  test('a malformed hex throws', () => {
    assert.throws(() => contrastRatio('#FFF', '#000000'), /#FFF/);
  });
});

describe('checkTokens', () => {
  test('the fixture has every token name', () => {
    assert.deepEqual(Object.keys(validTokens().light).sort(), [...TOKEN_NAMES].sort());
  });

  test('a valid token file passes', () => {
    assert.deepEqual(checkTokens(validTokens()), []);
  });

  test('a 4.4:1 pair fails', () => {
    const muted = '#787878';
    assert.equal(Math.round(contrastRatio(muted, '#FFFFFF') * 10) / 10, 4.4);
    const tokens = validTokens();
    tokens.light['text-muted'] = muted;
    assert.deepEqual(checkTokens(tokens), [
      'light: text-muted on bg is 4.41:1, needs 4.5:1',
      'light: text-muted on surface is 4.41:1, needs 4.5:1',
      'light: text-muted on surface-2 is 4.41:1, needs 4.5:1',
    ]);
  });

  test('a pair just under 3:1 fails', () => {
    const tokens = validTokens();
    tokens.dark.outline = '#585858';
    const problems = checkTokens(tokens);
    assert.ok(problems.length > 0);
    for (const problem of problems) assert.match(problem, /^dark: outline on .+, needs 3:1$/);
  });

  test('each on-* color is checked on its own fill', () => {
    const tokens = validTokens();
    tokens.light['on-primary'] = '#000000';
    tokens.dark['on-danger'] = '#FFFFFF';
    tokens.light['on-primary-soft'] = '#FFFFFF';
    assert.deepEqual(checkTokens(tokens), [
      'light: on-primary on primary is 1.00:1, needs 4.5:1',
      'light: on-primary-soft on primary-soft is 1.00:1, needs 4.5:1',
      'dark: on-danger on danger is 1.00:1, needs 4.5:1',
    ]);
  });

  test('on-success and on-warning are checked on their own fills', () => {
    const tokens = validTokens();
    tokens.light['on-success'] = '#000000';
    tokens.dark['on-warning'] = '#FFFFFF';
    assert.deepEqual(checkTokens(tokens), [
      'light: on-success on success is 1.00:1, needs 4.5:1',
      'dark: on-warning on warning is 1.00:1, needs 4.5:1',
    ]);
  });

  test('success and warning need 3:1 on bg and surface, as icon and dot colors', () => {
    const tokens = validTokens();
    // Under 3:1 on the page fails as a graphic; the on-* text on these fills still passes.
    tokens.light.success = '#999999';
    tokens.light['on-success'] = '#000000';
    tokens.dark.warning = '#555555';
    tokens.dark['on-warning'] = '#FFFFFF';
    assert.deepEqual(checkTokens(tokens), [
      'light: success on bg is 2.84:1, needs 3:1',
      'light: success on surface is 2.84:1, needs 3:1',
      'dark: warning on bg is 2.81:1, needs 3:1',
      'dark: warning on surface is 2.81:1, needs 3:1',
    ]);
  });

  test('on-cat is checked on every category color', () => {
    const tokens = validTokens();
    tokens.light['cat-tale'] = '#FFFFFF';
    tokens.dark['cat-tale'] = '#FFFFFF';
    assert.deepEqual(checkTokens(tokens), [
      'light: on-cat on cat-tale is 1.00:1, needs 4.5:1',
      'dark: on-cat on cat-tale is 1.00:1, needs 4.5:1',
    ]);
  });

  test('a missing token key fails', () => {
    const tokens = validTokens();
    delete tokens.dark['primary-soft'];
    assert.deepEqual(checkTokens(tokens), ['dark: missing token "primary-soft"']);
  });

  test('an extra token key fails', () => {
    const tokens = validTokens();
    tokens.light.accent = '#000000';
    assert.deepEqual(checkTokens(tokens), ['light: extra token "accent"']);
  });

  test('a missing or extra scheme fails', () => {
    const { light } = validTokens();
    assert.deepEqual(checkTokens({ light, dim: light }), [
      'missing scheme "dark"',
      'extra scheme "dim"',
    ]);
  });

  test('a file that is not an object fails', () => {
    assert.deepEqual(checkTokens([]), ['expected an object with "light" and "dark"']);
  });

  test('a malformed hex fails without a contrast report', () => {
    const tokens = validTokens();
    tokens.light.text = 'black';
    assert.deepEqual(checkTokens(tokens), ['light: text is "black", expected #RRGGBB']);
  });

  test('a category color that differs between schemes fails', () => {
    const tokens = validTokens();
    tokens.dark['cat-real'] = '#111111';
    tokens.dark['on-cat'] = '#FEFEFE';
    assert.deepEqual(checkTokens(tokens), [
      'cat-real differs between schemes: #000000 / #111111',
      'on-cat differs between schemes: #FFFFFF / #FEFEFE',
    ]);
  });
});

describe('findTokenFiles', () => {
  test('finds every tokens.json below the directory', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
    dirs.push(dir);
    mkdirSync(join(dir, 'a', 'b'), { recursive: true });
    writeFileSync(join(dir, 'tokens.json'), '{}');
    writeFileSync(join(dir, 'a', 'b', 'tokens.json'), '{}');
    writeFileSync(join(dir, 'a', 'other.json'), '{}');
    assert.deepEqual(
      findTokenFiles(dir).map((file) => relative(dir, file).replaceAll('\\', '/')),
      ['a/b/tokens.json', 'tokens.json'],
    );
  });

  test('a directory without token files gives an empty list', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
    dirs.push(dir);
    assert.deepEqual(findTokenFiles(dir), []);
  });
});

// Each token file in the app gets its own test, so a failure names the file.
// No token file means no test here, and that passes.
describe('token files in src', () => {
  test('the app has one token file, the theme default', () => {
    const names = findTokenFiles(join(root, 'src')).map((file) =>
      relative(root, file).replaceAll('\\', '/'),
    );
    assert.deepEqual(names, ['src/shared/ui/theme/tokens.json']);
  });

  // The splash and the Android icon show before the theme loads, so they take the dark page color.
  test('app.json fills the splash and the adaptive icon with the dark bg', () => {
    const { dark } = JSON.parse(
      readFileSync(join(root, 'src/shared/ui/theme/tokens.json'), 'utf8'),
    );
    const { expo } = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8'));
    const splash = expo.plugins.find(
      (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen',
    );
    assert.equal(splash?.[1].backgroundColor, dark.bg);
    assert.equal(expo.android.adaptiveIcon.backgroundColor, dark.bg);
    assert.equal(expo.userInterfaceStyle, 'automatic');
  });

  for (const file of findTokenFiles(join(root, 'src'))) {
    test(`${relative(root, file).replaceAll('\\', '/')} meets the contrast pairs`, () => {
      assert.deepEqual(checkTokens(JSON.parse(readFileSync(file, 'utf8'))), []);
    });
  }
});

// Passes every palette rule against `validTokens()`: black ink on mid grays,
// a black tint under white dark text, and a white wash under black light text.
function validPalette() {
  return {
    from: '#808080',
    to: '#8C8C8C',
    shade: '#999999',
    accent: '#FFC857',
    ink: '#000000',
    tint: '#000000',
    wash: '#FFFFFF',
  };
}

function validPalettes() {
  const list = () => Array.from({ length: 4 }, validPalette);
  return { original: list(), real: list(), classic: list(), tale: list() };
}

const fixture = () => [{ name: 'fixture', tokens: validTokens() }];

describe('checkPalettes', () => {
  test('valid palettes pass', () => {
    assert.deepEqual(checkPalettes(validPalettes(), fixture()), []);
  });

  test('a low-contrast ink fails', () => {
    const palettes = validPalettes();
    palettes.real[2].ink = '#333333';
    const problems = checkPalettes(palettes, fixture());
    assert.ok(problems.length > 0);
    for (const problem of problems)
      assert.match(problem, /^real\[2\]: ink on (from→to at \d+%|shade) is /);
  });

  test('an ink that reads on the gradient but not on shade fails on shade alone', () => {
    const palettes = validPalettes();
    palettes.real[2].shade = '#333333';
    assert.deepEqual(checkPalettes(palettes, fixture()), [
      'real[2]: ink on shade is 1.66:1, needs 4.5:1',
    ]);
  });

  test('a dip in the middle of a gradient fails', () => {
    const palettes = validPalettes();
    Object.assign(palettes.tale[0], { from: '#FF0000', to: '#00D000', shade: '#FFFFFF' });
    assert.equal(contrastRatio('#000000', '#FF0000') >= 4.5, true);
    assert.equal(contrastRatio('#000000', '#00D000') >= 4.5, true);
    assert.deepEqual(checkPalettes(palettes, fixture()), [
      'tale[0]: ink on from→to at 25% is 3.70:1, needs 4.5:1',
      'tale[0]: ink on from→to at 50% is 3.89:1, needs 4.5:1',
    ]);
  });

  test("a tint too light for a token file's dark text-muted fails", () => {
    const tokens = validTokens();
    tokens.dark['text-muted'] = '#B3B3B3';
    const palettes = validPalettes();
    palettes.classic[1].tint = '#484848';
    assert.deepEqual(checkPalettes(palettes, [{ name: 'muted', tokens }]), [
      'classic[1] with muted: dark text-muted on tint→bg at 0% is 4.36:1, needs 4.5:1',
    ]);
  });

  test("a wash too dark for a token file's light text-muted fails", () => {
    const palettes = validPalettes();
    palettes.original[3].wash = '#555555';
    const problems = checkPalettes(palettes, fixture());
    assert.ok(problems.length > 0);
    for (const problem of problems) {
      assert.match(problem, /^original\[3\] with fixture: light text(-muted)? on wash→bg at \d+%/);
    }
  });

  test('a stop too near a bg fails', () => {
    const palettes = validPalettes();
    palettes.original[0].from = '#EEEEEE';
    assert.deepEqual(checkPalettes(palettes, fixture()), [
      'original[0] with fixture: from on light bg is 1.16:1, needs 1.5:1',
    ]);
  });

  test('a stop too near the dark bg only fails', () => {
    const palettes = validPalettes();
    // White ink reads on the whole gradient and on shade; only `from` sinks into black.
    Object.assign(palettes.classic[2], {
      from: '#1A1A1A',
      to: '#595959',
      shade: '#333333',
      ink: '#FFFFFF',
    });
    assert.deepEqual(checkPalettes(palettes, fixture()), [
      'classic[2] with fixture: from on dark bg is 1.20:1, needs 1.5:1',
    ]);
  });

  test('a missing key fails', () => {
    const palettes = validPalettes();
    delete palettes.tale[3].wash;
    assert.deepEqual(checkPalettes(palettes, fixture()), ['tale[3]: missing key "wash"']);
  });

  test('an extra key or a malformed hex fails', () => {
    const palettes = validPalettes();
    palettes.real[0].glow = '#FFFFFF';
    palettes.real[1].accent = 'gold';
    assert.deepEqual(checkPalettes(palettes, fixture()), [
      'real[0]: extra key "glow"',
      'real[1]: accent is "gold", expected #RRGGBB',
    ]);
  });

  test('a missing or extra category fails', () => {
    const { original, real, classic } = validPalettes();
    assert.deepEqual(checkPalettes({ original, real, classic, poem: real }, fixture()), [
      'missing category "tale"',
      'extra category "poem"',
    ]);
  });

  test('fewer than four palettes in a category fails', () => {
    const palettes = validPalettes();
    palettes.classic.pop();
    assert.deepEqual(checkPalettes(palettes, fixture()), [
      'classic: expected at least 4 palettes, got 3',
    ]);
  });

  test('a file that is not an object of lists fails', () => {
    assert.deepEqual(checkPalettes([], fixture()), ['expected an object of categories']);
    const palettes = validPalettes();
    palettes.tale = 'green';
    palettes.real[0] = null;
    assert.deepEqual(checkPalettes(palettes, fixture()), [
      'real[0]: expected an object of colors',
      'tale: expected a list of palettes',
    ]);
  });
});

describe('checkPaletteFile', () => {
  test('a missing palettes.json fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'palettes-'));
    dirs.push(dir);
    const file = join(dir, 'palettes.json');
    assert.deepEqual(checkPaletteFile(file, []), [`missing ${file}`]);
  });

  test('reads the file and checks it against each token file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'palettes-'));
    dirs.push(dir);
    const palettes = join(dir, 'palettes.json');
    const tokens = join(dir, 'tokens.json');
    const broken = validPalettes();
    broken.original[0].from = '#EEEEEE';
    writeFileSync(palettes, JSON.stringify(broken));
    writeFileSync(tokens, JSON.stringify(validTokens()));
    assert.deepEqual(checkPaletteFile(palettes, [tokens]), [
      `original[0] with ${tokens}: from on light bg is 1.16:1, needs 1.5:1`,
    ]);
  });
});

// The real cover palettes against every token file in the app.
describe('cover palettes in src', () => {
  test('src/shared/lib/cover/palettes.json meets the palette rules', () => {
    const tokenFiles = findTokenFiles(join(root, 'src'));
    assert.ok(tokenFiles.length > 0);
    const names = tokenFiles.map((file) => relative(root, file).replaceAll('\\', '/'));
    const problems = checkPaletteFile(join(root, PALETTES_FILE), tokenFiles);
    assert.deepEqual(
      problems.map((problem) => problem.replaceAll(root, '').replaceAll('\\', '/')),
      [],
      `checked against ${names.join(', ')}`,
    );
  });
});
