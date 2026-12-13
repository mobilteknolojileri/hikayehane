// Static rules for GitHub Actions files. No YAML library is installed, so the
// helpers read the files line by line and rely on Prettier's two-space indent.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));
const workflowsDir = join(root, '.github', 'workflows');
const actionsDir = join(root, '.github', 'actions');

const PINNED_USES = /^[\w.-]+\/[\w.-]+(\/[\w./-]+)?@[0-9a-f]{40}$/;
const TAG_COMMENT = /^\s+#\s+v\d/;
const USES_LINE = /^\s*(?:-\s+)?uses:\s*(\S+)(.*)$/;
const RUN_KEY = /^(\s*)(-\s+)?run:\s*(.*)$/;
const BANNED_TRIGGERS = /\b(pull_request_target|workflow_run)\b/;

function indentOf(line) {
  return line.length - line.trimStart().length;
}

function isBlank(line) {
  return line.trim() === '' || line.trim().startsWith('#');
}

// Lines after `start` that are indented deeper than `indent`, up to the first
// non-blank line that isn't.
function blockAfter(lines, start, indent) {
  const body = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    if (!isBlank(lines[i]) && indentOf(lines[i]) <= indent) break;
    body.push(lines[i]);
  }
  return body;
}

function usesValues(text) {
  return text
    .split('\n')
    .map((line) => USES_LINE.exec(line))
    .filter((match) => match !== null)
    .map(([, ref, rest]) => ({ ref, rest }));
}

function isPinnedUse({ ref, rest }) {
  return PINNED_USES.test(ref) && TAG_COMMENT.test(rest);
}

// The text of every `run:` value: a `|` or `>` block, or a plain or quoted
// value with any lines that continue it deeper than the key.
function runBodies(text) {
  const lines = text.split('\n');
  const bodies = [];
  lines.forEach((line, index) => {
    const match = RUN_KEY.exec(line);
    if (match === null) return;
    const [, spaces, dash = '', value] = match;
    const keyIndent = spaces.length + dash.length;
    const continued = blockAfter(lines, index, keyIndent);
    const body = /^[|>]/.test(value) ? continued : [value, ...continued];
    bodies.push(body.join('\n'));
  });
  return bodies;
}

// Every step that uses actions/checkout, as the lines of that step.
function checkoutSteps(text) {
  const lines = text.split('\n');
  const steps = [];
  lines.forEach((line, index) => {
    const match = USES_LINE.exec(line);
    if (match === null || !match[1].startsWith('actions/checkout@')) return;
    let start = index;
    while (start >= 0 && !/^\s*-\s/.test(lines[start])) start -= 1;
    assert.ok(start >= 0, `no step found for line ${index + 1}`);
    steps.push([lines[start], ...blockAfter(lines, start, indentOf(lines[start]))]);
  });
  return steps;
}

// Job ids under the top-level `jobs:` key, each with its body lines.
function jobsOf(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => /^jobs:\s*$/.test(line));
  if (start === -1) return new Map();
  const jobs = new Map();
  let current = null;
  for (const line of blockAfter(lines, start, 0)) {
    const key = /^ {2}([\w-]+):\s*(?:#.*)?$/.exec(line);
    if (key !== null) {
      current = [];
      jobs.set(key[1], current);
    } else if (current !== null) {
      current.push(line);
    }
  }
  return jobs;
}

// The job ids a job's body lists under `needs`, inline or as a block list.
function needsOf(body) {
  const index = body.findIndex((line) => /^ {4}needs:/.test(line));
  if (index === -1) return [];
  const inline = /^ {4}needs:\s*(.+)$/.exec(body[index]);
  if (inline !== null) {
    return inline[1]
      .replace(/^\[|\]$/g, '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return blockAfter(body, index, 4)
    .filter((line) => !isBlank(line))
    .map((line) => line.trim().replace(/^-\s*/, ''));
}

// Top-level `permissions` that grant no write: `{}`, `read-all`, or a block of
// `read` and `none` entries.
function hasReadOnlyPermissions(text) {
  const lines = text.split('\n');
  const index = lines.findIndex((line) => /^permissions:/.test(line));
  if (index === -1) return false;
  const inline = /^permissions:\s*(.*?)\s*(?:#.*)?$/.exec(lines[index])[1];
  if (inline !== '') return inline === '{}' || inline === 'read-all';
  const entries = blockAfter(lines, index, 0).filter((line) => !isBlank(line));
  return (
    entries.length > 0 &&
    entries.every((line) => /^\s+[\w-]+:\s*(?:read|none)\s*(?:#.*)?$/.test(line))
  );
}

// The steps under a job's `steps:` key, each as its lines.
function stepsOf(body) {
  const index = body.findIndex((line) => /^ {4}steps:\s*(?:#.*)?$/.test(line));
  if (index === -1) return [];
  const steps = [];
  for (const line of blockAfter(body, index, 4)) {
    if (/^ {6}-\s/.test(line)) steps.push([line]);
    else if (steps.length > 0) steps.at(-1).push(line);
  }
  return steps;
}

// The inline value of a step's own `key`, on the dash line or at the step's key indent.
function stepValue(step, key) {
  const pattern = new RegExp(`^(?: {6}- | {8})${key}:\\s*(.*?)\\s*$`);
  for (const line of step) {
    const match = pattern.exec(line);
    if (match !== null) return match[1];
  }
  return undefined;
}

// The exact gate condition, since `&&` or a negation would let a red build pass.
const GATE_CONDITION =
  "contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled')";

// True when a gate job always runs and fails if a needed job failed or was cancelled.
function isFailGate(body) {
  const always = body.some((line) => /^ {4}if:\s*always\(\)\s*(?:#.*)?$/.test(line));
  return (
    always &&
    stepsOf(body).some(
      (step) =>
        (stepValue(step, 'if') ?? '').replace(/\s+/g, ' ') === GATE_CONDITION &&
        stepValue(step, 'run') === 'exit 1' &&
        stepValue(step, 'continue-on-error') === undefined,
    )
  );
}

function isWorkflowFile(name) {
  return /\.ya?ml$/.test(name);
}

function isActionFile(name) {
  return /^action\.ya?ml$/.test(name);
}

function actionFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return actionFiles(path);
    return isActionFile(entry.name) ? [path] : [];
  });
}

function workflowFiles() {
  if (!existsSync(workflowsDir)) return [];
  return readdirSync(workflowsDir)
    .filter(isWorkflowFile)
    .map((name) => join(workflowsDir, name));
}

function load(paths) {
  return paths.map((path) => ({
    name: relative(root, path).replaceAll('\\', '/'),
    text: readFileSync(path, 'utf8').replaceAll('\r\n', '\n'),
  }));
}

const workflows = load(workflowFiles());
const allFiles = [...workflows, ...load(actionFiles(actionsDir))];

describe('helpers', () => {
  test('isPinnedUse accepts a full SHA with a tag comment', () => {
    const sha = 'a'.repeat(40);
    assert.equal(isPinnedUse({ ref: `actions/checkout@${sha}`, rest: ' # v7.0.1' }), true);
    assert.equal(
      isPinnedUse({ ref: `github/codeql-action/upload-sarif@${sha}`, rest: ' # v4' }),
      true,
    );
  });

  test('isPinnedUse rejects a tag, a short SHA, a missing comment, local paths, and docker refs', () => {
    const sha = 'a'.repeat(40);
    assert.equal(isPinnedUse({ ref: 'actions/checkout@v7', rest: ' # v7' }), false);
    assert.equal(isPinnedUse({ ref: 'actions/checkout@abc1234', rest: ' # v7' }), false);
    assert.equal(isPinnedUse({ ref: `actions/checkout@${sha}`, rest: '' }), false);
    assert.equal(isPinnedUse({ ref: `actions/checkout@${sha}`, rest: ' # main' }), false);
    assert.equal(isPinnedUse({ ref: 'docker://alpine:3', rest: ' # v3' }), false);
    // actionlint rejects `$/`, and zizmor flags `./`, so steps stay inline.
    assert.equal(isPinnedUse({ ref: './.github/actions/setup', rest: '' }), false);
    assert.equal(isPinnedUse({ ref: '$/.github/actions/setup', rest: '' }), false);
  });

  test('runBodies reads inline and block values', () => {
    const text = [
      'steps:',
      '  - run: echo one',
      '  - name: two',
      '    run: |',
      '      echo "${{ github.ref }}"',
      '      echo after',
      '    env:',
      '      A: b',
    ].join('\n');
    assert.deepEqual(runBodies(text), [
      'echo one',
      '      echo "${{ github.ref }}"\n      echo after',
    ]);
  });

  test('checkoutSteps returns the whole step for both step shapes', () => {
    const sha = 'a'.repeat(40);
    const text = [
      'steps:',
      `  - uses: actions/checkout@${sha} # v7.0.1`,
      '    with:',
      '      persist-credentials: false',
      '  - name: Check out',
      `    uses: actions/checkout@${sha} # v7.0.1`,
      '  - run: echo done',
    ].join('\n');
    const steps = checkoutSteps(text);
    assert.equal(steps.length, 2);
    assert.ok(steps[0].some((line) => line.includes('persist-credentials: false')));
    assert.ok(!steps[1].some((line) => line.includes('persist-credentials')));
  });

  test('jobsOf and needsOf read job ids and both needs shapes', () => {
    const text = [
      'jobs:',
      '  a:',
      '    runs-on: x',
      '  b:',
      '    needs: [a]',
      '  c:',
      '    needs:',
      '      - a',
      '      - b',
      'other: 1',
    ].join('\n');
    const jobs = jobsOf(text);
    assert.deepEqual([...jobs.keys()], ['a', 'b', 'c']);
    assert.deepEqual(needsOf(jobs.get('b')), ['a']);
    assert.deepEqual(needsOf(jobs.get('c')), ['a', 'b']);
    assert.deepEqual(needsOf(jobs.get('a')), []);
  });

  test('runBodies reads a plain value that continues on deeper lines', () => {
    const text = [
      'steps:',
      '  - run: echo one',
      '      "${{ github.ref }}"',
      '  - name: two',
      '    run:',
      '      echo two',
      '    env:',
      '      A: b',
    ].join('\n');
    assert.deepEqual(runBodies(text), ['echo one\n      "${{ github.ref }}"', '\n      echo two']);
  });

  test('jobsOf reads a job id with a trailing comment', () => {
    const jobs = jobsOf(['jobs:', '  lint: # extra gate', '    runs-on: x'].join('\n'));
    assert.deepEqual([...jobs.keys()], ['lint']);
  });

  test('isWorkflowFile and isActionFile accept .yml and .yaml', () => {
    assert.equal(isWorkflowFile('ci.yml'), true);
    assert.equal(isWorkflowFile('ci.yaml'), true);
    assert.equal(isWorkflowFile('notes.md'), false);
    assert.equal(isActionFile('action.yml'), true);
    assert.equal(isActionFile('action.yaml'), true);
    assert.equal(isActionFile('other.yml'), false);
  });

  test('hasReadOnlyPermissions accepts {}, read-all, and read or none blocks', () => {
    assert.equal(hasReadOnlyPermissions('permissions: {}\n'), true);
    assert.equal(hasReadOnlyPermissions('permissions: read-all # all read\n'), true);
    const block = 'permissions:\n  contents: read\n  # comment\n  pages: none\njobs:\n';
    assert.equal(hasReadOnlyPermissions(block), true);
  });

  test('hasReadOnlyPermissions rejects write, a missing key, and an empty block', () => {
    assert.equal(hasReadOnlyPermissions('permissions: write-all\n'), false);
    assert.equal(hasReadOnlyPermissions('permissions:\n  contents: read\n  pages: write\n'), false);
    assert.equal(hasReadOnlyPermissions('permissions: { contents: write }\n'), false);
    assert.equal(hasReadOnlyPermissions('permissions:\njobs:\n'), false);
    assert.equal(hasReadOnlyPermissions('on: push\njobs:\n  a:\n    permissions: {}\n'), false);
  });

  test('isFailGate needs if: always() and a failure or cancelled step that exits 1', () => {
    const gate = [
      'jobs:',
      '  ci:',
      '    if: always()',
      '    needs: [a]',
      '    steps:',
      '      - name: Fail',
      "        if: contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled')",
      '        run: exit 1',
    ].join('\n');
    const body = (text) => jobsOf(text).get('ci');
    assert.equal(isFailGate(body(gate)), true);
    assert.equal(isFailGate(body(gate.replace('    if: always()\n', ''))), false);
    assert.equal(isFailGate(body(gate.replace(/ {8}if: .*/, '        if: false'))), false);
    const noCancelled = gate.replace(" || contains(needs.*.result, 'cancelled')", '');
    assert.equal(isFailGate(body(noCancelled)), false);
    assert.equal(isFailGate(body(gate.replace('run: exit 1', 'run: exit 0'))), false);
    assert.equal(isFailGate(body(gate.replace(' || ', ' && '))), false);
    const inverted = gate.replace(
      "contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled')",
      "!contains(needs.*.result, 'failure') && !contains(needs.*.result, 'cancelled')",
    );
    assert.equal(isFailGate(body(inverted)), false);
    const tolerated = gate.replace(
      '        run: exit 1',
      '        continue-on-error: true\n        run: exit 1',
    );
    assert.equal(isFailGate(body(tolerated)), false);
  });
});

describe('workflow files', () => {
  test('the ci and scorecard workflows exist', () => {
    const names = allFiles.map((file) => file.name);
    for (const expected of ['.github/workflows/ci.yml', '.github/workflows/scorecard.yml']) {
      assert.ok(names.includes(expected), `${expected} is missing`);
    }
  });

  test('every uses is a full SHA with a version tag comment', () => {
    for (const { name, text } of allFiles) {
      for (const use of usesValues(text)) {
        assert.ok(isPinnedUse(use), `${name}: ${use.ref}${use.rest}`);
      }
    }
  });

  test('every workflow sets read-only top-level permissions', () => {
    for (const { name, text } of workflows) {
      assert.ok(hasReadOnlyPermissions(text), `${name}: top-level permissions must grant no write`);
    }
  });

  test('no workflow uses pull_request_target or workflow_run', () => {
    for (const { name, text } of workflows) {
      assert.doesNotMatch(text, BANNED_TRIGGERS, name);
    }
  });

  test('no run block expands an expression', () => {
    for (const { name, text } of allFiles) {
      for (const body of runBodies(text)) {
        assert.ok(!body.includes('${{'), `${name}: pass the value through env: in\n${body}`);
      }
    }
  });

  test('every checkout sets persist-credentials: false', () => {
    for (const { name, text } of allFiles) {
      for (const step of checkoutSteps(text)) {
        assert.ok(
          step.some((line) => /^\s*persist-credentials:\s*false\s*$/.test(line)),
          `${name}: checkout without persist-credentials: false\n${step.join('\n')}`,
        );
      }
    }
  });

  test('the ci job needs every other job in ci.yml', () => {
    const ci = workflows.find((file) => file.name === '.github/workflows/ci.yml');
    assert.ok(ci, 'ci.yml is missing');
    const jobs = jobsOf(ci.text);
    assert.ok(jobs.has('ci'), 'ci.yml has no ci job');
    const others = [...jobs.keys()].filter((id) => id !== 'ci').sort();
    assert.ok(others.length > 0, 'ci.yml has no jobs besides ci');
    assert.deepEqual([...needsOf(jobs.get('ci'))].sort(), others);
  });

  test('the ci job always runs and fails when a needed job failed or was cancelled', () => {
    const ci = workflows.find((file) => file.name === '.github/workflows/ci.yml');
    assert.ok(ci, 'ci.yml is missing');
    assert.ok(isFailGate(jobsOf(ci.text).get('ci')), 'the ci job is not a fail gate');
  });

  // GitHub titles a squash commit `<PR title> (#N)`, so the check lints that.
  test('the commits job lints the PR title with its number, as main will see it', () => {
    const ci = workflows.find((file) => file.name === '.github/workflows/ci.yml');
    assert.ok(ci, 'ci.yml is missing');
    const step = stepsOf(jobsOf(ci.text).get('commits') ?? []).find((lines) =>
      (stepValue(lines, 'run') ?? '').includes('$PR_TITLE'),
    );
    assert.ok(step, 'the commits job has no PR title step');
    assert.equal(stepValue(step, 'if'), "github.event_name == 'pull_request'");
    const text = step.join('\n');
    assert.match(text, /^ +PR_NUMBER: \$\{\{ github\.event\.pull_request\.number \}\}$/m);
    assert.match(text, /printf '%s\\n' "\$PR_TITLE \(#\$PR_NUMBER\)" \| pnpm exec commitlint/);
  });

  // D-88: outside PRs need a sign-off. Renovate is skipped by its login, and
  // pushes to main never run the check.
  test('the commits job checks DCO sign-offs on pull requests only, except Renovate', () => {
    const ci = workflows.find((file) => file.name === '.github/workflows/ci.yml');
    assert.ok(ci, 'ci.yml is missing');
    const step = stepsOf(jobsOf(ci.text).get('commits') ?? []).find(
      (lines) => stepValue(lines, 'run') === 'pnpm check:dco',
    );
    assert.ok(step, 'the commits job has no `pnpm check:dco` step');
    assert.equal(
      stepValue(step, 'if'),
      "github.event_name == 'pull_request' && github.event.pull_request.user.login != 'renovate[bot]'",
    );
  });
});
