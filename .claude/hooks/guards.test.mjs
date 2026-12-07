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

test('guard-git blocks gh commands that change GitHub', () => {
  for (const command of [
    'gh api -X PATCH repos/o/r -f allow_merge_commit=false',
    'gh api --method PUT repos/o/r/vulnerability-alerts',
    'gh api --method=DELETE repos/o/r/rulesets/1',
    'gh api -XPOST repos/o/r/rulesets --input ruleset.json',
    'gh api -X "PATCH" repos/o/r -F x=1',
    'gh api repos/o/r/rulesets -f name=main',
    'gh api repos/o/r/rulesets --field name=main',
    'gh api repos/o/r/rulesets --raw-field name=main',
    'gh api repos/o/r/rulesets --input ruleset.json',
    "gh api graphql -f query='mutation { addStar(input: {}) { clientMutationId } }'",
    'gh secret set RELEASE_KEY < key.pem',
    'gh secret delete RELEASE_KEY',
    'gh variable set APP_ID --body 1',
    'gh pr merge 12 --squash',
    'gh pr create --fill',
    'gh pr close 12',
    'gh issue comment 3 --body x',
    'gh release create v0.1.0',
    'gh workflow run ci.yml',
    'gh run rerun 123',
    'gh repo edit --enable-auto-merge',
    'gh ruleset create',
    'gh label create bug',
    'cd app && gh pr merge 1',
    'bash -c "gh secret set X"',
    'gh api -XDELETE repos/o/r/rulesets/1',
    'gh api -H "Accept: application/json" -X PUT repos/o/r/topics',
    'gh api graphql --input query.json',
    'gh api graphql -F query=@query.graphql',
    'gh api graphql -f query="$(cat query.graphql)"',
    'gh pr -R o/r merge 12 --squash',
    'gh -R o/r secret set X',
    'gh --repo o/r pr merge 1',
    'gh release --repo=o/r create v1',
    'gh rs create',
    'gh project item-add 1',
    'gh codespace delete --all',
    'gh agent-task create x',
    'gh extension install owner/gh-x',
    '"C:\\Program Files\\GitHub CLI\\gh.exe" api -X PUT repos/o/r',
    "& 'C:\\Program Files\\GitHub CLI\\gh.exe' pr merge 1",
    '"C:\\Program Files\\Git\\cmd\\git.exe" push',
    'gh api graphql --input=query.json',
    'gh api -X GET graphql -f query=@query.graphql',
    'gh pr --body list merge 1 --squash',
    'gh release --notes list create v1',
    '"gh" pr merge 1',
    "'gh' secret set X",
    '& "gh" pr merge 1',
    '"git" push',
  ]) {
    assert.equal(git(command), BLOCKED, command);
  }
});

test('guard-git allows gh reads', () => {
  for (const command of [
    'gh api repos/o/r',
    'gh api repos/o/r/rulesets --jq ".[].name"',
    'gh api -X GET search/issues -f q=repo:o/r',
    'gh api --method GET repos/o/r/commits -F per_page=5',
    'gh api graphql -f query=\'{ repository(owner: "o", name: "r") { id } }\'',
    'gh api user --jq .id',
    'gh secret list',
    'gh variable list',
    'gh pr list',
    'gh pr view 12',
    'gh pr checks 12',
    'gh pr diff 12',
    'gh issue list',
    'gh release list',
    'gh release view v0.1.0',
    'gh release download v1.7.12 -R rhysd/actionlint -p "*.zip"',
    'gh run list --branch main',
    'gh run view 123 --log-failed',
    'gh workflow list',
    'gh ruleset list',
    'gh auth status',
    'gh repo view',
    'gh repo clone o/r',
    'gh api -X "GET" repos/o/r',
    'gh api -H "Accept: application/json" graphql -f query=x',
    'gh api --paginate repos/o/r/pulls --jq ".[].number"',
    'gh -R o/r pr list',
    'gh pr -R o/r view 12',
    'gh release verify v1',
    'gh search repos expo',
    'gh status',
    'gh variable get APP_ID',
    'gh --version',
    'gh',
    '"C:\\Program Files\\GitHub CLI\\gh.exe" pr list',
    'gh event listen --resource x --event y',
    'gh project list',
    'gh codespace list',
    'gh agent-task list',
    'gh pr view 12 -R o/r --json title',
    'gh pr --help',
    'git commit -m "gh"',
  ]) {
    assert.equal(git(command), ALLOWED, command);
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
