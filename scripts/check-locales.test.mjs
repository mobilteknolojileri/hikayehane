import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, test } from 'node:test';

import { checkLocales } from './check-locales.mjs';

const dirs = [];

// Writes `{ lang: { ns: json } }` as `<dir>/<lang>/<ns>.json` and returns the dir.
function fixture(locales) {
  const dir = mkdtempSync(join(tmpdir(), 'locales-'));
  dirs.push(dir);
  for (const [lang, namespaces] of Object.entries(locales)) {
    mkdirSync(join(dir, lang));
    for (const [ns, json] of Object.entries(namespaces)) {
      writeFileSync(join(dir, lang, `${ns}.json`), JSON.stringify(json));
    }
  }
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('checkLocales', () => {
  test('equal key sets pass', () => {
    const dir = fixture({
      tr: { common: { appName: 'Hikayehane', play: 'Oynat' } },
      en: { common: { play: 'Play', appName: 'Hikayehane' } },
    });
    assert.deepEqual(checkLocales(dir, 'tr'), []);
  });

  test('a missing key is reported', () => {
    const dir = fixture({
      tr: { common: { appName: 'Hikayehane', play: 'Oynat' } },
      en: { common: { appName: 'Hikayehane' } },
    });
    assert.deepEqual(checkLocales(dir, 'tr'), ['en/common.json is missing key "play"']);
  });

  test('an extra key is reported', () => {
    const dir = fixture({
      tr: { common: { appName: 'Hikayehane' } },
      en: { common: { appName: 'Hikayehane', stop: 'Stop' } },
    });
    assert.deepEqual(checkLocales(dir, 'tr'), ['en/common.json has extra key "stop"']);
  });

  test('a missing namespace file is reported', () => {
    const dir = fixture({
      tr: { common: { appName: 'Hikayehane' }, player: { play: 'Oynat' } },
      en: { common: { appName: 'Hikayehane' } },
    });
    assert.deepEqual(checkLocales(dir, 'tr'), ['en/player.json is missing']);
  });

  test('an extra namespace file is reported', () => {
    const dir = fixture({
      tr: { common: { appName: 'Hikayehane' } },
      en: { common: { appName: 'Hikayehane' }, player: { play: 'Play' } },
    });
    assert.deepEqual(checkLocales(dir, 'tr'), ['en/player.json has no tr source']);
  });

  test('nested keys are compared by their full path', () => {
    const dir = fixture({
      tr: { common: { player: { play: 'Oynat', pause: 'Duraklat' } } },
      en: { common: { player: { play: 'Play' }, pause: 'Pause' } },
    });
    assert.deepEqual(checkLocales(dir, 'tr'), [
      'en/common.json is missing key "player.pause"',
      'en/common.json has extra key "pause"',
    ]);
  });

  test('plural suffixes count as separate keys', () => {
    const dir = fixture({
      tr: { common: { story_one: '{{count}} hikaye', story_other: '{{count}} hikaye' } },
      en: { common: { story_one: '{{count}} story' } },
    });
    assert.deepEqual(checkLocales(dir, 'tr'), ['en/common.json is missing key "story_other"']);
  });

  test('a missing source language throws', () => {
    const dir = fixture({ en: { common: { appName: 'Hikayehane' } } });
    assert.throws(() => checkLocales(dir, 'tr'), /tr/);
  });
});

describe('check-locales CLI', () => {
  const script = fileURLToPath(new URL('./check-locales.mjs', import.meta.url));

  test('passes on the repo locales', () => {
    const output = execFileSync(process.execPath, [script], { encoding: 'utf8' });
    assert.match(output, /match/);
  });

  test('exits non-zero and names the mismatch', () => {
    const dir = fixture({
      tr: { common: { appName: 'Hikayehane', play: 'Oynat' } },
      en: { common: { appName: 'Hikayehane' } },
    });
    const run = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /en\/common\.json is missing key "play"/);
  });
});
