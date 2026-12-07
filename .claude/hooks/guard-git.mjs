// PreToolUse guard for Bash and PowerShell calls (D-11).
// Claude commits with the owner's identity and signature, but never pushes,
// changes the identity, turns off signing, skips git hooks, throws work away,
// or changes GitHub through `gh`.
// Exit code 2 blocks the call and returns stderr to Claude.
// A seatbelt against mistakes, not a sandbox: `git` is matched as a word in any
// command segment, so a line that names a blocked command outside quotes is
// refused too and can be rephrased. The cases live in guards.test.mjs.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

const PUSH = "pushing is the owner's step";
const HOOKS = 'git hooks are never skipped';
const IDENTITY = "commits keep the owner's identity and signature";
const WORK = 'work is never thrown away';
const TRAILER = 'commits carry no Co-Authored-By trailer';
const GITHUB = "changes on GitHub are the owner's step";

const QUOTED = /"(?:[^"\\]|\\.)*"|'[^']*'/g;
const HEREDOC = /<<-?\s*['"]?(\w+)['"]?[\s\S]*?\n\s*\1\b/g;
const SHELL_SCRIPT =
  /\b(?:bash|sh|zsh|pwsh|powershell|cmd)(?:\.exe)?\s+(?:-\S+\s+)*?(?:-l?c|-Command|\/c)\s+("(?:[^"\\]|\\.)*"|'[^']*')/gi;

// A quoted git or gh, bare or as a path such as "C:\Program Files\GitHub CLI\gh.exe", keeps
// only the program name, and a quoted `gh api` method keeps its word, before quoted strings are emptied.
const QUOTED_TOOL = /(["'])(?:[^"'\n]*[\\/])?((?:gh|git)(?:\.exe)?)\1/gi;
const QUOTED_METHOD = /(-X|--method)(\s+|=)(["'])([A-Za-z]+)\3/g;
// `-c "key=value"` loses its quotes before quoted strings are emptied, so the key stays readable.
const CONFIG_ARG = /-c\s+(["'])([\w.]+)\s*=(?:(?!\1).)*\1/g;
// Subcommands that run the pre-commit, commit-msg, or pre-push hooks. A read such as
// `git -c core.hooksPath=/dev/null log` runs none of them, so it passes.
const RUNS_HOOKS = new Set([
  'commit',
  'merge',
  'pull',
  'rebase',
  'cherry-pick',
  'revert',
  'am',
  'push',
]);

const problems = new Set();

function reasonForKey(key) {
  if (/^core\.hookspath$/i.test(key)) return HOOKS;
  if (/^(?:user\.(?:name|email|signingkey)|commit\.gpgsign|gpg\.[\w.]+)$/i.test(key))
    return IDENTITY;
  return null;
}

const shortFlag = (token, letter) => new RegExp(`^-[A-Za-z]*${letter}[A-Za-z]*$`).test(token);

function checkGit(args) {
  const overrides = [];
  let at = 0;
  while (at < args.length && args[at].startsWith('-')) {
    if (args[at] === '-c') overrides.push((args[at + 1] ?? '').split('=')[0]);
    at += /^(?:-[cC]|--git-dir|--work-tree|--namespace|--exec-path)$/.test(args[at]) ? 2 : 1;
  }
  const sub = (args[at] ?? '').toLowerCase();
  const rest = args.slice(at + 1);
  const words = rest.filter((token) => !token.startsWith('-'));
  const has = (...flags) => rest.some((token) => flags.includes(token));
  const short = (letter) => rest.some((token) => shortFlag(token, letter));

  if (sub === 'push') problems.add(PUSH);
  for (const key of overrides) {
    const reason = reasonForKey(key);
    if (reason === IDENTITY || (reason === HOOKS && RUNS_HOOKS.has(sub))) problems.add(reason);
  }
  if (has('--no-verify') || (sub === 'commit' && short('n'))) problems.add(HOOKS);
  if (has('--no-gpg-sign')) problems.add(IDENTITY);
  if (sub === 'commit' && rest.some((token) => token.startsWith('--author')))
    problems.add(IDENTITY);

  if (sub === 'config') {
    const verb = ['set', 'unset', 'get', 'list'].includes(words[0]) ? words.shift() : null;
    const reads = verb
      ? verb === 'get' || verb === 'list'
      : words.length < 2 && !has('--unset', '--unset-all', '--add', '--replace-all');
    const reason = reasonForKey(words[0] ?? '');
    if (reason && !reads) problems.add(reason);
  }

  if (sub === 'reset' && has('--hard')) problems.add(WORK);
  if (sub === 'clean' && (has('--force') || short('f'))) problems.add(WORK);
  if (sub === 'checkout' || sub === 'switch') {
    const forced = has('--force', '--discard-changes') || short('f');
    const creates = rest.some((token) => /^(?:-[bBcC]|--orphan|--track|--detach)$/.test(token));
    // A path checkout overwrites the file. Quoted words were emptied to "", and
    // Expo Router paths need quotes, so an emptied word counts as a path.
    const isPath = (word) => word === '""' || word === '.' || existsSync(resolve(ROOT, word));
    const paths =
      sub === 'checkout' && (has('--') || (!creates && (words.length > 1 || words.some(isPath))));
    if (forced || paths) problems.add(WORK);
  }
  if (sub === 'restore') {
    const staged = has('--staged') || short('S');
    const worktree = has('--worktree') || short('W');
    if (!staged || worktree) problems.add(WORK);
  }
  if (sub === 'branch' && (short('D') || (has('--force') && has('--delete', '-d'))))
    problems.add(WORK);
  if (sub === 'stash' && ['drop', 'clear'].includes(words[0])) problems.add(WORK);
}

// gh groups that never change GitHub. `api` has its own check below.
const GH_ANY = new Set(['search', 'status', 'browse', 'help', 'version', 'completion', 'config']);
// Read-only subcommands of the other known groups. Any other subcommand, and
// any group that isn't listed (aliases, extensions, new gh commands), is blocked.
const GH_READS = {
  pr: ['list', 'view', 'status', 'diff', 'checks', 'checkout'],
  issue: ['list', 'view', 'status'],
  release: ['list', 'view', 'download', 'verify', 'verify-asset'],
  run: ['list', 'view', 'watch', 'download'],
  workflow: ['list', 'view'],
  secret: ['list'],
  variable: ['list', 'get'],
  label: ['list'],
  cache: ['list'],
  ruleset: ['list', 'view', 'check'],
  gist: ['list', 'view', 'clone'],
  repo: ['list', 'view', 'clone', 'set-default'],
  org: ['list'],
  event: ['listen'],
  project: ['list', 'view', 'field-list', 'item-list'],
  codespace: ['list', 'view'],
  'agent-task': ['list', 'view'],
  auth: ['status', 'token'],
  extension: ['list', 'search', 'browse'],
  attestation: ['verify', 'download', 'trusted-root'],
  'ssh-key': ['list'],
  'gpg-key': ['list'],
};
// gh flags whose value is the next token, so it isn't read as a subcommand.
const GH_VALUE_FLAGS = new Set([
  '-R',
  '--repo',
  '-H',
  '--header',
  '-X',
  '--method',
  '-f',
  '-F',
  '--field',
  '--raw-field',
  '--input',
  '-q',
  '--jq',
  '-t',
  '--template',
  '-p',
  '--preview',
  '--hostname',
  '--cache',
]);
const FIELD = /^(?:-[fF]|--(?:raw-)?field\b|--input\b)/;

function positionals(args) {
  const words = [];
  for (let at = 0; at < args.length; at += 1) {
    if (GH_VALUE_FLAGS.has(args[at])) at += 1;
    else if (!args[at].startsWith('-')) words.push(args[at]);
  }
  return words;
}

// True when a flag that may take a value sits between the group and the
// subcommand, so its value could pass for a read subcommand (`gh pr --body list merge`).
function looseFlagBeforeSub(args) {
  let words = 0;
  for (let at = 0; at < args.length && words < 2; at += 1) {
    const token = args[at];
    if (GH_VALUE_FLAGS.has(token)) at += 1;
    else if (!token.startsWith('-')) words += 1;
    else if (words === 1 && !token.includes('=') && !/^-R./.test(token)) return true;
  }
  return false;
}

// `gh api` sends GET unless a method other than GET is given, or fields are
// given without a method. A GraphQL call reads only when its query is in the
// command text without a mutation, whatever the method; a query from a file
// or `$(...)` counts as a write.
function ghApiWrites(args, text) {
  if (positionals(args)[0] === 'graphql')
    return (
      args.some((token) => /^--input\b/.test(token) || token.includes('=@')) ||
      /\bmutation\b|\$\(|`/i.test(text)
    );
  let method = null;
  for (const [index, token] of args.entries()) {
    if (token === '-X' || token === '--method') method = args[index + 1] ?? '';
    else if (token.startsWith('--method=')) method = token.slice('--method='.length);
    else if (/^-X./.test(token)) method = token.slice(2);
  }
  if (method !== null) return method.toUpperCase() !== 'GET';
  return args.some((token) => FIELD.test(token));
}

function checkGh(args, text) {
  const [group, sub] = positionals(args);
  if (group === undefined || GH_ANY.has(group)) return;
  if (group !== 'api' && sub !== undefined && looseFlagBeforeSub(args)) problems.add(GITHUB);
  if (group === 'api') {
    if (ghApiWrites(args.slice(args.indexOf('api') + 1), text)) problems.add(GITHUB);
    return;
  }
  if (group === 'repo' && sub === 'create' && args.includes('--push')) problems.add(PUSH);
  if (group === 'repo' && sub === 'delete') problems.add(WORK);
  const reads = GH_READS[group];
  if (!reads || (sub !== undefined && !reads.includes(sub))) problems.add(GITHUB);
}

function inspect(text) {
  // A commit message is data: heredoc bodies and quoted strings are emptied
  // before commands are read. The checks below that need quoted text use `text`.
  const stripped = text
    .replace(HEREDOC, '')
    .replace(QUOTED_TOOL, '$2')
    .replace(QUOTED_METHOD, '$1$2$4')
    .replace(CONFIG_ARG, '-c $2=x')
    .replace(QUOTED, '""');

  for (const segment of stripped.split(/&&|\|\||\$\(|[\n;|&(){}`]/)) {
    const tokens = segment.trim().split(/\s+/).filter(Boolean);
    const git = tokens.findIndex((token) => /^(?:.*[\\/])?git(?:\.exe)?$/i.test(token));
    if (git !== -1) checkGit(tokens.slice(git + 1));
    const gh = tokens.findIndex((token) => /^(?:.*[\\/])?gh(?:\.exe)?$/i.test(token));
    if (gh !== -1) checkGh(tokens.slice(gh + 1), text);
  }

  if (/\bGIT_(?:AUTHOR|COMMITTER)_(?:NAME|EMAIL)\b/.test(stripped)) problems.add(IDENTITY);
  if (/co-authored-by:/i.test(text)) problems.add(TRAILER);

  // A shell run with -c takes its script as one quoted argument.
  for (const match of text.matchAll(SHELL_SCRIPT)) {
    inspect(match[1].slice(1, -1).replace(/\\(["'\\])/g, '$1'));
  }
}

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);

let command = '';
try {
  command = JSON.parse(Buffer.concat(chunks).toString('utf8')).tool_input?.command ?? '';
} catch {
  command = '';
}

inspect(command);

if (problems.size > 0) {
  process.stderr.write(
    `Blocked by .claude/hooks/guard-git.mjs: ${[...problems].join('; ')}. See the commit skill.`,
  );
  process.exitCode = 2;
}
