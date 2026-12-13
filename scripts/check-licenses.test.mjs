import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, test } from 'node:test';

import { checkLicenses, isAllowed } from './check-licenses.mjs';

// One entry in the shape `pnpm licenses list --prod --json` prints.
function pkg(name, license) {
  return {
    name,
    versions: ['1.0.0'],
    paths: [`C:\\repo\\node_modules\\${name}`],
    ...(license === undefined ? {} : { license }),
    author: 'Someone',
    homepage: `https://example.com/${name}`,
    description: `The ${name} package`,
  };
}

// Groups packages by license the way pnpm does, with `Unknown` for a missing one.
function report(...packages) {
  const groups = {};
  for (const entry of packages) {
    const key = entry.license ?? 'Unknown';
    (groups[key] ??= []).push(entry);
  }
  return groups;
}

describe('isAllowed', () => {
  test('an allowed id passes', () => {
    assert.equal(isAllowed('MIT'), true);
    assert.equal(isAllowed('Apache-2.0'), true);
  });

  test('an id outside the allowlist fails', () => {
    assert.equal(isAllowed('GPL-2.0-only'), false);
  });

  test('the GPL family fails, because the store permission cannot cover it (D-89)', () => {
    for (const id of [
      'GPL-2.0-or-later',
      'GPL-3.0-only',
      'GPL-3.0+',
      'LGPL-2.1',
      'LGPL-3.0-or-later',
      'AGPL-3.0-only',
      'AGPL-3.0-or-later',
    ]) {
      assert.equal(isAllowed(id), false, id);
    }
  });

  test('the + stays part of the id', () => {
    const allowed = new Set(['MIT', 'EPL-2.0+']);
    assert.equal(isAllowed('EPL-2.0', allowed), false);
    assert.equal(isAllowed('EPL-2.0 +', allowed), false);
    assert.equal(isAllowed('(MIT AND EPL-2.0+)', allowed), true);
  });

  test('WITH fails unless the exact pair is allowed', () => {
    assert.equal(isAllowed('Apache-2.0 WITH LLVM-exception'), false);
    const pair = new Set(['Apache-2.0 WITH LLVM-exception']);
    assert.equal(isAllowed('Apache-2.0 WITH LLVM-exception', pair), true);
    assert.equal(isAllowed('(Apache-2.0 WITH LLVM-exception OR SSPL-1.0)', pair), true);
    assert.equal(isAllowed('Apache-2.0 WITH Other-exception', pair), false);
    assert.equal(isAllowed('Apache-2.0', pair), false);
    assert.equal(isAllowed('Apache-2.0 WITH', pair), false);
  });

  test('OR passes when either side is allowed', () => {
    assert.equal(isAllowed('(MIT OR GPL-2.0-only)'), true);
    assert.equal(isAllowed('(GPL-2.0-only OR SSPL-1.0)'), false);
  });

  test('AND needs both sides allowed', () => {
    assert.equal(isAllowed('MIT AND GPL-2.0-only'), false);
    assert.equal(isAllowed('(MIT AND Apache-2.0)'), true);
  });

  test('AND binds tighter than OR', () => {
    assert.equal(isAllowed('GPL-2.0-only AND SSPL-1.0 OR MIT'), true);
    assert.equal(isAllowed('MIT AND (GPL-2.0-only OR ISC)'), true);
    assert.equal(isAllowed('MIT AND (GPL-2.0-only OR SSPL-1.0)'), false);
  });

  test('a missing, unknown, or malformed license fails', () => {
    assert.equal(isAllowed(undefined), false);
    assert.equal(isAllowed(''), false);
    assert.equal(isAllowed('Unknown'), false);
    assert.equal(isAllowed('SEE LICENSE IN LICENSE.md'), false);
    assert.equal(isAllowed('(MIT OR'), false);
    assert.equal(isAllowed('MIT ISC'), false);
  });
});

describe('checkLicenses', () => {
  test('allowed licenses pass', () => {
    const tree = report(pkg('a', 'MIT'), pkg('b', 'ISC'), pkg('c', '(MIT OR GPL-2.0-only)'));
    assert.deepEqual(checkLicenses(tree, {}), []);
  });

  test('a disallowed license is reported with its package', () => {
    const tree = report(pkg('a', 'MIT'), pkg('b', 'MIT AND GPL-2.0-only'));
    assert.deepEqual(checkLicenses(tree, {}), ['b@1.0.0: MIT AND GPL-2.0-only is not allowed']);
  });

  test('a missing license is reported', () => {
    const tree = report(pkg('a'));
    assert.deepEqual(checkLicenses(tree, {}), ['a@1.0.0: no license']);
  });

  test('a named exception passes', () => {
    const tree = report(pkg('odd', 'MIT/X11'));
    const exceptions = { odd: { license: 'MIT/X11', reason: 'MIT spelled the old way' } };
    assert.deepEqual(checkLicenses(tree, exceptions), []);
  });

  test('an exception for a different license fails, even an allowed one', () => {
    const exceptions = { odd: { license: 'MIT/X11', reason: 'MIT spelled the old way' } };
    assert.deepEqual(checkLicenses(report(pkg('odd', 'SSPL-1.0')), exceptions), [
      'odd@1.0.0: SSPL-1.0 does not match its exception (MIT/X11)',
    ]);
    assert.deepEqual(checkLicenses(report(pkg('odd', 'MIT')), exceptions), [
      'odd@1.0.0: MIT does not match its exception (MIT/X11)',
    ]);
  });

  test('an unused exception fails', () => {
    const tree = report(pkg('a', 'MIT'));
    const exceptions = { gone: { license: 'MIT/X11', reason: 'MIT spelled the old way' } };
    assert.deepEqual(checkLicenses(tree, exceptions), [
      'exception for "gone" matches no package; remove it',
    ]);
  });
});

describe('check-licenses CLI', () => {
  const script = fileURLToPath(new URL('./check-licenses.mjs', import.meta.url));
  const dirs = [];

  function reportFile(tree) {
    const dir = mkdtempSync(join(tmpdir(), 'licenses-'));
    dirs.push(dir);
    const file = join(dir, 'licenses.json');
    writeFileSync(file, JSON.stringify(tree));
    return file;
  }

  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  test('passes on an allowed report', () => {
    const run = spawnSync(process.execPath, [script, reportFile(report(pkg('a', 'MIT')))], {
      encoding: 'utf8',
    });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /1 production package/);
  });

  test('exits non-zero and names the package', () => {
    const file = reportFile(report(pkg('a', 'MIT'), pkg('b', 'GPL-2.0-only')));
    const run = spawnSync(process.execPath, [script, file], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /- b@1\.0\.0: GPL-2\.0-only is not allowed/);
  });
});
