// PreToolUse guard for Write and Edit on code files (D-11).
// Suppression comments, `any`, and focused or skipped tests are banned: fix the
// cause instead. Exit code 2 blocks the write and returns stderr to Claude.
// Marker names are matched on the raw text, because a suppression is itself a
// comment. `any` is matched on code with comments and strings removed, so prose
// that names it is not a hit. This directory is exempt because it names them.
import { isAbsolute, relative } from 'node:path';

const ROOT = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);

let input = null;
try {
  input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
} catch {
  input = null;
}

const filePath = (input?.tool_input?.file_path ?? '').replace(/\\/g, '/');
const rel = (isAbsolute(filePath) ? relative(ROOT, filePath) : filePath).replace(/\\/g, '/');
const inside = filePath !== '' && !rel.startsWith('../') && !isAbsolute(rel);
const isCode = inside && /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(rel);
const exempt = /^\.claude\/hooks\//.test(rel);

// `any` in a type position: after a cast, or after an annotation, generic,
// union, or default and before whatever ends the type. Prose in JSX such as
// "Note: any story" is not a hit. The cases live in guards.test.mjs.
const ANY_TYPE =
  /\bas\s+any\b|(?:[:<,|&=(]\s*|\b(?:extends|keyof)\s+)any(?![\w$-])(?=\s*(?:[>,|&)\];=[{}]|$))/m;

// Drops comments and the bodies of string and template literals. Approximate by
// design: it only has to tell code tokens from prose.
function codeOnly(source) {
  let out = '';
  let i = 0;
  while (i < source.length) {
    const two = source.slice(i, i + 2);
    if (two === '//') {
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if (two === '/*') {
      i += 2;
      while (i < source.length && source.slice(i, i + 2) !== '*/') i++;
      i += 2;
      continue;
    }
    const quote = source[i];
    if (quote === '"' || quote === "'" || quote === '`') {
      i++;
      while (i < source.length && source[i] !== quote) i += source[i] === '\\' ? 2 : 1;
      i++;
      out += '""';
      continue;
    }
    out += source[i];
    i++;
  }
  return out;
}

if (input && isCode && !exempt) {
  const edits = Array.isArray(input.tool_input?.edits) ? input.tool_input.edits : [];
  const raw = [
    input.tool_input?.content ?? '',
    input.tool_input?.new_string ?? '',
    ...edits.map((edit) => edit?.new_string ?? ''),
  ].join('\n');
  const code = codeOnly(raw);
  const found = [];
  if (/@ts-(?:ignore|expect-error|nocheck)/.test(raw))
    found.push('a TypeScript suppression comment');
  if (/eslint-(?:disable)/.test(raw)) found.push('an ESLint suppression comment');
  if (/biome-(?:ignore)|oxlint-(?:disable)/.test(raw)) found.push('a linter suppression comment');
  if (ANY_TYPE.test(code)) found.push('an any type or cast');
  if (
    /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(rel) &&
    /\b(?:it|test|describe)\.(?:skip|only)\s*\(|\b(?:fit|fdescribe|xit|xdescribe)\s*\(/.test(code)
  ) {
    found.push('a focused or skipped test');
  }
  if (found.length > 0) {
    process.stderr.write(
      `Blocked write to ${rel}: ${found.join(', ')}. Suppressions are banned (AGENTS.md); fix the code or the rule instead.`,
    );
    process.exitCode = 2;
  }
}
