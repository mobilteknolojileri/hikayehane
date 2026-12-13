import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, test } from 'node:test';

import { checkCommits, parseLog, signOffs } from './check-dco.mjs';

const ADA = { name: 'Ada Lovelace', email: 'ada@example.com' };
const BOT = { name: 'GitHub', email: 'noreply@github.com' };

function commit({ author = ADA, committer = ADA, message }) {
  return {
    sha: 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678',
    subject: message.split('\n')[0],
    author,
    committer,
    message,
  };
}

function signed(person) {
  return `fix(ui): keep the tab bar visible\n\nSigned-off-by: ${person.name} <${person.email}>\n`;
}

describe('signOffs', () => {
  test('reads every Signed-off-by trailer', () => {
    const message = [
      'feat(ui): add a screen',
      '',
      'Signed-off-by: Ada Lovelace <ada@example.com>',
      'Co-authored-by: Someone <someone@example.com>',
      'Signed-off-by: Grace Hopper <grace@example.com>',
    ].join('\n');
    assert.deepEqual(signOffs(message), [
      { name: 'Ada Lovelace', email: 'ada@example.com' },
      { name: 'Grace Hopper', email: 'grace@example.com' },
    ]);
  });

  test('ignores a trailer without an email and text that only mentions one', () => {
    const message = 'fix(ui): x\n\nSigned-off-by: Ada Lovelace\nSee Signed-off-by: A <a@b.c>\n';
    assert.deepEqual(signOffs(message), []);
  });
});

describe('checkCommits', () => {
  test('a sign-off matching the author passes', () => {
    assert.deepEqual(checkCommits([commit({ committer: BOT, message: signed(ADA) })]), []);
  });

  test('a sign-off matching the committer passes', () => {
    const grace = { name: 'Grace Hopper', email: 'grace@example.com' };
    assert.deepEqual(checkCommits([commit({ committer: grace, message: signed(grace) })]), []);
  });

  test('a missing trailer fails and names the commit', () => {
    const problems = checkCommits([commit({ message: 'fix(ui): keep the tab bar visible\n' })]);
    assert.deepEqual(problems, [
      'a1b2c3d4e5f6 fix(ui): keep the tab bar visible: no Signed-off-by for Ada Lovelace <ada@example.com>',
    ]);
  });

  test('a sign-off with a different email fails', () => {
    const other = { name: ADA.name, email: 'ada@other.example.com' };
    assert.equal(checkCommits([commit({ message: signed(other) })]).length, 1);
  });

  test('a sign-off with a different name fails', () => {
    const other = { name: 'Someone Else', email: ADA.email };
    assert.equal(checkCommits([commit({ message: signed(other) })]).length, 1);
  });

  test('case differences in the name, the email, and the key pass', () => {
    const message = 'fix(ui): x\n\nsigned-off-by: ADA lovelace <Ada@Example.COM>\n';
    assert.deepEqual(checkCommits([commit({ message })]), []);
  });

  test('one matching trailer among several passes', () => {
    const message = [
      'fix(ui): x',
      '',
      'Signed-off-by: Grace Hopper <grace@example.com>',
      'Signed-off-by: Ada Lovelace <ada@example.com>',
    ].join('\n');
    assert.deepEqual(checkCommits([commit({ message })]), []);
  });

  test('only the failing commits are reported', () => {
    const good = commit({ message: signed(ADA) });
    const bad = { ...commit({ message: 'docs(repo): y\n' }), sha: 'f'.repeat(40) };
    const problems = checkCommits([good, bad]);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /^ffffffffffff docs\(repo\): y:/);
  });
});

describe('parseLog', () => {
  test('splits records and fields from the git log format', () => {
    const record = (sha, message) =>
      [sha, 'Ada Lovelace', 'ada@example.com', 'GitHub', 'noreply@github.com', message].join(
        '\x1f',
      ) + '\x1e';
    const text = `${record('1'.repeat(40), 'feat(ui): one\n\nbody\n')}\n${record('2'.repeat(40), 'fix(ui): two\n')}\n`;
    assert.deepEqual(parseLog(text), [
      {
        sha: '1'.repeat(40),
        subject: 'feat(ui): one',
        author: ADA,
        committer: BOT,
        message: 'feat(ui): one\n\nbody\n',
      },
      {
        sha: '2'.repeat(40),
        subject: 'fix(ui): two',
        author: ADA,
        committer: BOT,
        message: 'fix(ui): two\n',
      },
    ]);
  });

  test('an empty log has no commits', () => {
    assert.deepEqual(parseLog(''), []);
  });
});

describe('check-dco CLI', () => {
  const script = fileURLToPath(new URL('./check-dco.mjs', import.meta.url));
  const dirs = [];

  // A repo that ignores the user's git config, so signing and hooks stay off.
  function repo() {
    const dir = mkdtempSync(join(tmpdir(), 'dco-'));
    dirs.push(dir);
    const config = join(dir, 'empty.gitconfig');
    writeFileSync(config, '');
    const env = {
      ...process.env,
      GIT_CONFIG_GLOBAL: config,
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_AUTHOR_NAME: ADA.name,
      GIT_AUTHOR_EMAIL: ADA.email,
      GIT_COMMITTER_NAME: ADA.name,
      GIT_COMMITTER_EMAIL: ADA.email,
    };
    const work = join(dir, 'work');
    const git = (...args) => {
      const run = spawnSync('git', args, { cwd: work, env, encoding: 'utf8' });
      assert.equal(run.status, 0, run.stderr);
      return run.stdout.trim();
    };
    spawnSync('git', ['init', '--quiet', '--initial-branch=main', work], { env });
    const commitAs = (message) => git('commit', '--quiet', '--allow-empty', '-m', message);
    const dco = (...args) =>
      spawnSync(process.execPath, [script, ...args], { cwd: work, env, encoding: 'utf8' });
    return { git, commitAs, dco };
  }

  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  test('passes when every commit in the range is signed off', () => {
    const { commitAs, dco } = repo();
    commitAs('chore(repo): base');
    commitAs(signed(ADA));
    const run = dco('HEAD~1..HEAD');
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /1 commit/);
  });

  test('fails on an unsigned commit and prints the fix', () => {
    const { commitAs, dco } = repo();
    commitAs('chore(repo): base');
    commitAs('fix(ui): unsigned');
    const run = dco('HEAD~1..HEAD');
    assert.equal(run.status, 1);
    assert.match(run.stderr, /fix\(ui\): unsigned: no Signed-off-by/);
    assert.match(run.stderr, /git rebase --signoff/);
  });

  // A pull request's merge checkout: HEAD^1 is the base and HEAD^2 the PR head.
  test('by default checks the PR side of a merge and skips base commits merged in', () => {
    const { git, commitAs, dco } = repo();
    commitAs('chore(repo): base');
    git('switch', '--quiet', '-c', 'feature');
    commitAs(signed(ADA));
    git('switch', '--quiet', 'main');
    commitAs('chore(repo): unsigned push by the owner');
    git('switch', '--quiet', 'feature');
    git('merge', '--quiet', '--no-ff', '--no-edit', '--signoff', 'main');
    git('switch', '--quiet', 'main');
    git('merge', '--quiet', '--no-ff', '--no-edit', 'feature');
    const run = dco();
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /2 commits/);
  });

  // A merge commit can carry code of its own, so it needs a sign-off too.
  test('fails on an unsigned merge commit in the pull request', () => {
    const { git, commitAs, dco } = repo();
    commitAs('chore(repo): base');
    git('switch', '--quiet', '-c', 'feature');
    commitAs(signed(ADA));
    git('switch', '--quiet', 'main');
    commitAs('chore(repo): unsigned push by the owner');
    git('switch', '--quiet', 'feature');
    git('merge', '--quiet', '--no-ff', '-m', 'chore(repo): merge main', 'main');
    git('switch', '--quiet', 'main');
    git('merge', '--quiet', '--no-ff', '--no-edit', 'feature');
    const run = dco();
    assert.equal(run.status, 1);
    assert.match(run.stderr, /chore\(repo\): merge main: no Signed-off-by/);
  });

  test('fails with a hint when the default range has no merge to read', () => {
    const { commitAs, dco } = repo();
    commitAs('chore(repo): base');
    const run = dco();
    assert.equal(run.status, 1);
    assert.match(run.stderr, /"HEAD\^1\.\.HEAD\^2" is not a commit range git can read/);
  });

  test('rejects a range that looks like an option', () => {
    const { commitAs, dco } = repo();
    commitAs('chore(repo): base');
    const run = dco('--output=x');
    assert.equal(run.status, 1);
    assert.match(run.stderr, /not a commit range/);
  });
});
