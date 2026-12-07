// Checks that every production dependency has a license compatible with the
// app's AGPL-3.0-or-later (D-30). Dev tools aren't distributed, so only the
// `--prod` tree counts. Run directly, it reads `pnpm licenses list --prod --json`,
// or the JSON file given as the first argument.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// SPDX ids that can ship inside an AGPL-3.0-or-later app.
export const ALLOWED_LICENSES = new Set([
  'MIT',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  '0BSD',
  'CC0-1.0',
  'Unlicense',
  'BlueOak-1.0.0',
  'MPL-2.0',
  'Python-2.0',
  'CC-BY-4.0',
  'LGPL-2.1-only',
  'LGPL-2.1-or-later',
  'LGPL-3.0-only',
  'LGPL-3.0-or-later',
  'GPL-3.0-only',
  'GPL-3.0-or-later',
  'AGPL-3.0-only',
  'AGPL-3.0-or-later',
  'GPL-2.0-or-later',
  // Deprecated SPDX ids that old packages still use.
  'GPL-2.0+',
  'GPL-3.0',
  'GPL-3.0+',
  'LGPL-2.1',
  'LGPL-2.1+',
  'LGPL-3.0',
  'LGPL-3.0+',
  'AGPL-3.0',
  'AGPL-3.0+',
]);

// Package name to `{ license, reason }`. Only for a license that is clearly
// compatible but not written as an allowed SPDX expression.
export const EXCEPTIONS = {};

const OPERATORS = new Set(['AND', 'OR', 'WITH']);

function tokenize(expression) {
  return expression.match(/[()]|[^\s()]+/g) ?? [];
}

// Evaluates an SPDX expression against `allowed`. AND binds tighter than OR,
// and `id WITH exception` passes only if the whole pair is on the list.
// Throws on a malformed expression.
function evaluate(tokens, allowed) {
  let position = 0;
  const peek = () => tokens[position]?.toUpperCase();
  const next = () => tokens[position++];

  function license() {
    const token = next();
    if (token === undefined || token === ')' || OPERATORS.has(token.toUpperCase())) {
      throw new Error(`unexpected ${token ?? 'end'}`);
    }
    if (token === '(') {
      const value = or();
      if (next() !== ')') throw new Error('missing )');
      return value;
    }
    if (peek() === 'WITH') {
      next();
      const exception = next();
      if (exception === undefined) throw new Error('missing exception after WITH');
      return allowed.has(`${token} WITH ${exception}`);
    }
    return allowed.has(token);
  }

  function and() {
    let value = license();
    while (peek() === 'AND') {
      next();
      value = license() && value;
    }
    return value;
  }

  function or() {
    let value = and();
    while (peek() === 'OR') {
      next();
      value = and() || value;
    }
    return value;
  }

  const value = or();
  if (position !== tokens.length) throw new Error(`unexpected ${tokens[position]}`);
  return value;
}

/** True when the SPDX `expression` is satisfied by the allowed ids. */
export function isAllowed(expression, allowed = ALLOWED_LICENSES) {
  if (typeof expression !== 'string' || expression.trim() === '') return false;
  try {
    return evaluate(tokenize(expression), allowed);
  } catch {
    return false;
  }
}

function hasLicense(license) {
  return typeof license === 'string' && license.trim() !== '' && license !== 'Unknown';
}

/**
 * Checks a `pnpm licenses list --json` report (license to package list) and
 * returns one message per problem. An empty array means every package passes.
 */
export function checkLicenses(report, exceptions = EXCEPTIONS) {
  const problems = [];
  const seen = new Set();
  for (const entry of Object.values(report).flat()) {
    const id = `${entry.name}@${entry.versions.join(', ')}`;
    const exception = exceptions[entry.name];
    if (exception !== undefined) {
      seen.add(entry.name);
      if (entry.license !== exception.license) {
        problems.push(
          `${id}: ${entry.license ?? 'no license'} does not match its exception (${exception.license})`,
        );
      }
    } else if (!hasLicense(entry.license)) {
      problems.push(`${id}: no license`);
    } else if (!isAllowed(entry.license)) {
      problems.push(`${id}: ${entry.license} is not allowed`);
    }
  }
  for (const name of Object.keys(exceptions)) {
    if (!seen.has(name)) problems.push(`exception for "${name}" matches no package; remove it`);
  }
  return problems;
}

function readReport(file) {
  const json =
    file === undefined
      ? execSync('pnpm licenses list --prod --json', {
          encoding: 'utf8',
          maxBuffer: 64 * 1024 * 1024,
          stdio: ['ignore', 'pipe', 'inherit'],
        })
      : readFileSync(file, 'utf8');
  return JSON.parse(json);
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const report = readReport(process.argv[2]);
  const problems = checkLicenses(report);
  if (problems.length > 0) {
    console.error('Production licenses not compatible with AGPL-3.0-or-later (D-30):');
    for (const problem of problems) console.error(`- ${problem}`);
    process.exitCode = 1;
  } else {
    const count = Object.values(report).flat().length;
    const noun = count === 1 ? 'package' : 'packages';
    console.log(`Licenses of ${count} production ${noun} are AGPL-compatible.`);
  }
}
