import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'node:test';

const require = createRequire(import.meta.url);
const CLI = require.resolve('@commitlint/cli/cli.js');
const ROOT = fileURLToPath(new URL('..', import.meta.url));

// Runs the repo's commitlint config on `message`, piped through stdin.
function lint(message) {
  const run = spawnSync(process.execPath, [CLI, '--color', 'false'], {
    cwd: ROOT,
    input: message,
    encoding: 'utf8',
  });
  return { status: run.status, output: `${run.stdout}${run.stderr}` };
}

// A header of exactly `length` characters that starts with `prefix`.
function header(prefix, length) {
  const subject = 'update dependency ';
  const filler = length - prefix.length - subject.length;
  assert.ok(filler > 0, `prefix "${prefix}" is too long for ${length} characters`);
  const result = `${prefix}${subject}${'x'.repeat(filler)}`;
  assert.equal(result.length, length);
  return result;
}

function assertPasses(message) {
  const { status, output } = lint(message);
  assert.equal(status, 0, output);
}

function assertFails(message, reason) {
  const { status, output } = lint(message);
  assert.notEqual(status, 0, `expected a failure for: ${message}`);
  assert.match(output, reason);
}

describe('commitlint header length (D-04)', () => {
  test('a 61-character feat(app) header fails', () => {
    assertFails(header('feat(app): ', 61), /longer than 60 characters/);
  });

  test('a 60-character feat(app) header passes', () => {
    assertPasses(header('feat(app): ', 60));
  });

  for (const prefix of ['chore(deps): ', 'fix(deps): ']) {
    test(`a 61 to 100 character ${prefix.trim()} header passes`, () => {
      assertPasses(header(prefix, 61));
      assertPasses(header(prefix, 100));
    });

    test(`a 101-character ${prefix.trim()} header fails`, () => {
      assertFails(header(prefix, 101), /longer than 100 characters/);
    });
  }
});

describe('commitlint other rules on deps commits', () => {
  test('a deps header with an unknown type fails', () => {
    assertFails('bump(deps): update dependency expo to v59', /type-enum/);
  });

  test('a deps body line over 100 characters fails', () => {
    const message = `chore(deps): update dependency expo to v59\n\n${'x'.repeat(101)}\n`;
    assertFails(message, /body-max-line-length/);
  });
});

// GitHub titles a squash commit `<PR title> (#N)`, and that is what lands on main.
describe('commitlint on a squash title with the PR number', () => {
  test('a 60-character feat(app) header plus " (#12)" fails', () => {
    assertFails(`${header('feat(app): ', 60)} (#12)`, /longer than 60 characters/);
  });

  test('a 54-character feat(app) header plus " (#12)" passes', () => {
    assertPasses(`${header('feat(app): ', 54)} (#12)`);
  });

  test('a 90-character chore(deps) header plus " (#123)" passes', () => {
    assertPasses(`${header('chore(deps): ', 90)} (#123)`);
  });
});

// commitlint skips every rule for these by default, so they would land on main unchecked.
describe('commitlint default ignores are off', () => {
  for (const message of ['fixup! x', 'Merge branch x', 'Revert "x"', 'v1.2.3']) {
    test(`"${message}" fails`, () => {
      assertFails(message, /type-empty|subject-empty/);
    });
  }

  test('a conventional revert passes', () => {
    assertPasses('revert(app): undo the sleep timer');
  });
});
