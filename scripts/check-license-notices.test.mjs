// The AGPL section 7 permissions and the name and icon terms must stay published
// and linked from the docs contributors read, because contributions come in under them.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));
const LICENSE_FILES = ['LICENSE-PERMISSIONS', 'NOTICE'];

function readText(path) {
  return readFileSync(join(root, path), 'utf8');
}

/** Root Markdown files plus every Markdown or YAML file under `.github`. */
function publicDocs() {
  const rootDocs = readdirSync(root).filter((name) => name.endsWith('.md'));
  const githubDocs = readdirSync(join(root, '.github'), { recursive: true })
    .filter((name) => /\.(md|ya?ml)$/.test(name))
    .map((name) => join('.github', name));
  return [...rootDocs, ...githubDocs];
}

for (const file of LICENSE_FILES) {
  test(`${file} exists and isn't empty`, () => {
    assert.ok(existsSync(join(root, file)), `${file} is missing`);
    assert.notEqual(readText(file).trim(), '', `${file} is empty`);
  });
}

for (const doc of ['README.md', 'CONTRIBUTING.md']) {
  test(`${doc} links to ${LICENSE_FILES.join(' and ')}`, () => {
    const text = readText(doc);
    for (const file of LICENSE_FILES) {
      assert.ok(text.includes(`](${file})`), `${doc} has no link to ${file}`);
    }
  });
}

test('the pull request template names LICENSE-PERMISSIONS', () => {
  assert.ok(readText('.github/pull_request_template.md').includes('LICENSE-PERMISSIONS'));
});

test('no public doc says outside pull requests are not merged', () => {
  const docs = publicDocs();
  assert.ok(docs.includes('CONTRIBUTING.md'), 'CONTRIBUTING.md was not found');
  assert.deepEqual(
    docs.filter((doc) => readText(doc).includes("aren't merged yet")),
    [],
  );
});
