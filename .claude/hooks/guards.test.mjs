// Cases for the two guard hooks. Run with: node --test .claude/hooks/guards.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HOOKS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HOOKS, '../..');
const BLOCKED = 2;
const ALLOWED = 0;

function run(hook, toolInput) {
  const result = spawnSync(process.execPath, [join(HOOKS, hook)], {
    input: JSON.stringify({ tool_input: toolInput }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: ROOT },
    encoding: 'utf8',
  });
  return result.status;
}

const git = (command) => run('guard-git.mjs', { command });
const write = (path, content) =>
  run('guard-suppressions.mjs', { file_path: join(ROOT, path), content });

const heredoc = (body) => `git commit -F - <<'EOF'\nfeat(app): add x\n\n${body}\nEOF`;

test('guard-git blocks a push in every form', () => {
  for (const command of [
    'git push',
    'git push origin main',
    'git push --dry-run',
    'cd app && git push',
    'git commit -m x; git push',
    'git -C app push',
    'git --no-pager push',
    'git.exe push',
    'env git push',
    '& git push',
    'echo $(git push)',
    'bash -c "git push"',
    "powershell -NoProfile -Command 'git push'",
    'gh repo create hikayehane --public --source . --push',
  ]) {
    assert.equal(git(command), BLOCKED, command);
  }
});

test('guard-git blocks skipped hooks', () => {
  for (const command of [
    'git commit --no-verify -m "x"',
    'git commit -nm "x"',
    'git commit -an -m "x"',
    'git commit -m "x" -n',
    'git -c core.hooksPath=/dev/null commit -m "x"',
    'git -c "core.hooksPath=/dev/null" commit -m "x"',
    'git -c core.hooksPath=/dev/null rebase main',
    'git config core.hooksPath .none',
    'bash -lc "git commit --no-verify -m x"',
  ]) {
    assert.equal(git(command), BLOCKED, command);
  }
});

test('guard-git blocks identity and signing changes', () => {
  for (const command of [
    'git -c user.name=Foo commit -m x',
    'git -c "user.name=Foo" commit -m x',
    'git -c commit.gpgsign=false commit -m x',
    'git commit --no-gpg-sign -m x',
    'git commit --author="Foo <foo@example.com>" -m x',
    'GIT_AUTHOR_NAME=Foo git commit -m x',
    'GIT_COMMITTER_EMAIL=foo@example.com git commit -m x',
    'git config user.email foo@example.com',
    'git config --global user.name Foo',
    'git config --unset user.signingkey',
    'git config set commit.gpgsign false',
    heredoc('Co-Authored-By: Someone <someone@example.com>'),
  ]) {
    assert.equal(git(command), BLOCKED, command);
  }
});

test('guard-git blocks commands that throw work away', () => {
  for (const command of [
    'git reset --hard HEAD',
    'git clean -fd',
    'git clean --force',
    'git checkout -- src/a.ts',
    'git checkout .',
    'git checkout HEAD~1 src/a.ts',
    'git checkout AGENTS.md',
    'git checkout "app/(tabs)/index.tsx"',
    'git checkout -f main',
    'git switch --discard-changes main',
    'git restore src/a.ts',
    'git restore --staged --worktree src/a.ts',
    'git branch -D old',
    'git stash drop',
    'git stash clear',
    'gh repo delete hikayehane --yes',
  ]) {
    assert.equal(git(command), BLOCKED, command);
  }
});

test('guard-git allows normal work', () => {
  for (const command of [
    'git status',
    'git diff --stat',
    'git log -n 5 --oneline',
    'git log --author=someone',
    'git add src/a.ts',
    'git commit -m "fix(player): keep position after a call"',
    'git commit -am "docs: explain the -n flag and --no-verify"',
    'git commit -m "docs: say when to git push"',
    'git commit --amend --no-edit',
    heredoc('We push less often now, and reset --hard is blocked.'),
    'git reset --soft HEAD~1',
    'git restore --staged src/a.ts',
    'git checkout -b feat/player',
    'git checkout main',
    'git switch -c feat/player',
    'git stash',
    'git stash pop',
    'git branch -d merged',
    'git config user.name',
    'git config --get user.email',
    'git -c core.hooksPath=/dev/null log --oneline -5',
    'git -c "core.hooksPath=/dev/null" blame CLAUDE.md',
    'git -c core.hooksPath=/dev/null config --get user.name',
    'git remote add origin https://github.com/owner/hikayehane.git',
    'grep -rn "git push" docs',
    'gh repo view',
    'ls .git',
  ]) {
    assert.equal(git(command), ALLOWED, command);
  }
});

test('guard-suppressions blocks suppressions and any', () => {
  for (const content of [
    '// @ts-ignore\nfoo();',
    '// @ts-expect-error\nfoo();',
    '// @ts-nocheck',
    '/* eslint-disable */',
    '// eslint-disable-next-line no-console',
    'const x: any = 1;',
    'const x = y as any;',
    'const x = y as any as Story;',
    'const x = <any>y;',
    'function f(...args: any[]) {}',
    'function f(): any {}',
    'type M = Record<string, any>;',
    'const m = new Map<any, string>();',
    'type A = any;',
    'let v: string | any;',
    'function f<T = any>() {}',
    'interface S {\n  meta: any\n}',
  ]) {
    assert.equal(write('src/a.ts', content), BLOCKED, content);
  }
});

test('guard-suppressions blocks focused and skipped tests', () => {
  assert.equal(write('src/a.test.ts', 'it.only("x", () => {});'), BLOCKED);
  assert.equal(write('src/a.spec.tsx', 'describe.skip("x", () => {});'), BLOCKED);
  assert.equal(write('src/a.test.ts', 'xit("x", () => {});'), BLOCKED);
});

test('guard-suppressions allows clean code and files outside its scope', () => {
  for (const content of [
    'export function Card({ title }: Props) { return <Text>{title}</Text>; }',
    'export const A = () => <Text>Note: any story</Text>;',
    "const message = 'do not use any here'; // any is banned",
    'const o = { many: 1 }; const company: Company = c;',
    'const first = await Promise.any([a, b]);',
    'const x = y as unknown as Story;',
  ]) {
    assert.equal(write('src/a.tsx', content), ALLOWED, content);
  }
  assert.equal(write('docs/notes.md', 'const x: any = 1; // eslint-disable'), ALLOWED);
  assert.equal(write('.claude/hooks/x.mjs', '// eslint-disable'), ALLOWED);
  assert.equal(write('../other/a.ts', 'const x: any = 1;'), ALLOWED);
});
