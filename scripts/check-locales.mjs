// Checks that every locale has the same namespaces and keys as the source
// locale (D-26). Run directly, it checks the app's locales (or the directory
// given as the first argument) against `tr`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOCALES_DIR = fileURLToPath(new URL('../src/shared/i18n/locales/', import.meta.url));
const SOURCE_LANGUAGE = 'tr';

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Flattens nested objects into dotted leaf paths, the way i18next resolves keys.
function keyPaths(value, prefix = '') {
  if (!isObject(value)) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keyPaths(child, prefix === '' ? key : `${prefix}.${key}`),
  );
}

function namespaces(dir, lang) {
  return readdirSync(join(dir, lang))
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -'.json'.length))
    .sort();
}

function readKeys(dir, lang, ns) {
  return new Set(keyPaths(JSON.parse(readFileSync(join(dir, lang, `${ns}.json`), 'utf8'))));
}

/**
 * Compares every `<dir>/<lang>/<ns>.json` with the source language and returns
 * one message per mismatch. An empty array means the locales agree.
 */
export function checkLocales(dir, sourceLanguage) {
  if (!existsSync(join(dir, sourceLanguage))) {
    throw new Error(`Source locale "${sourceLanguage}" not found in ${dir}`);
  }
  const sourceNamespaces = namespaces(dir, sourceLanguage);
  const languages = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== sourceLanguage)
    .map((entry) => entry.name)
    .sort();

  const problems = [];
  for (const lang of languages) {
    const langNamespaces = namespaces(dir, lang);
    for (const ns of sourceNamespaces) {
      if (!langNamespaces.includes(ns)) {
        problems.push(`${lang}/${ns}.json is missing`);
        continue;
      }
      const sourceKeys = readKeys(dir, sourceLanguage, ns);
      const keys = readKeys(dir, lang, ns);
      for (const key of sourceKeys) {
        if (!keys.has(key)) problems.push(`${lang}/${ns}.json is missing key "${key}"`);
      }
      for (const key of keys) {
        if (!sourceKeys.has(key)) problems.push(`${lang}/${ns}.json has extra key "${key}"`);
      }
    }
    for (const ns of langNamespaces) {
      if (!sourceNamespaces.includes(ns)) {
        problems.push(`${lang}/${ns}.json has no ${sourceLanguage} source`);
      }
    }
  }
  return problems;
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const problems = checkLocales(process.argv[2] ?? LOCALES_DIR, SOURCE_LANGUAGE);
  if (problems.length > 0) {
    console.error(`Locale keys don't match the ${SOURCE_LANGUAGE} source:`);
    for (const problem of problems) console.error(`- ${problem}`);
    process.exitCode = 1;
  } else {
    console.log(`Locale keys match the ${SOURCE_LANGUAGE} source.`);
  }
}
