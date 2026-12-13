// Relative links in the public Markdown docs must point at files that exist, so
// a renamed file or heading can't leave a contributor at a 404.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, test } from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));

const FENCE = /^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[^\n]*$/gm;
const INLINE_CODE = /`[^`\n]*`/g;
// Matching on `](` also catches a link wrapped around a badge image.
const INLINE_LINK = /\]\(\s*(<[^>\n]*>|[^)\s]*)(?:\s+"[^"\n]*")?\s*\)/g;
const REFERENCE_LINK = /^ {0,3}\[[^\]\n]+\]:[ \t]*(<[^>\n]*>|\S+)/gm;
const HEADING = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/gm;
const SCHEME = /^[a-z][a-z\d+.-]*:|^\/\//i;

function withoutFences(markdown) {
  return markdown.replace(FENCE, '');
}

/** Every link target in a Markdown text, outside code. */
function linkTargets(markdown) {
  const text = withoutFences(markdown).replace(INLINE_CODE, '');
  return [...text.matchAll(INLINE_LINK), ...text.matchAll(REFERENCE_LINK)].map(([, target]) =>
    target.replace(/^<|>$/g, ''),
  );
}

/** The anchors GitHub gives the headings of a Markdown text. */
function headingAnchors(markdown) {
  const seen = new Map();
  return [...withoutFences(markdown).matchAll(HEADING)].map(([, heading]) => {
    const slug = heading
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-');
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    return count === 0 ? slug : `${slug}-${count}`;
  });
}

/** One message per relative link in `dir/file` whose file or heading is missing. */
function brokenLinks(dir, file) {
  const fileDir = dirname(join(dir, file));
  return linkTargets(readFileSync(join(dir, file), 'utf8'))
    .filter((target) => !SCHEME.test(target))
    .flatMap((target) => {
      const [pathAndQuery, anchor] = target.split('#', 2);
      const path = decodeURIComponent(pathAndQuery.split('?')[0]);
      const resolved =
        path === '' ? join(dir, file) : join(path.startsWith('/') ? dir : fileDir, path);
      if (!existsSync(resolved)) return [`${file} links to missing ${path}`];
      if (anchor === undefined || anchor === '' || !resolved.endsWith('.md')) return [];
      if (headingAnchors(readFileSync(resolved, 'utf8')).includes(anchor)) return [];
      return [`${file} links to missing heading ${path || file}#${anchor}`];
    });
}

const dirs = [];

// Writes `{ name: text }` into a new temp dir and returns the dir.
function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'doc-links-'));
  dirs.push(dir);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('linkTargets', () => {
  test('finds inline and reference links, without titles or angle brackets', () => {
    const markdown = [
      'See [the license](LICENSE) and [rules](<docs/a b.md> "Rules").',
      '',
      '[ref]: ./SECURITY.md',
    ].join('\n');
    assert.deepEqual(linkTargets(markdown), ['LICENSE', 'docs/a b.md', './SECURITY.md']);
  });

  test('skips links inside code', () => {
    const markdown = ['`[a](inline.md)`', '```md', '[b](fenced.md)', '```', '[c](real.md)'].join(
      '\n',
    );
    assert.deepEqual(linkTargets(markdown), ['real.md']);
  });
});

describe('brokenLinks', () => {
  test('a link to an existing file passes', () => {
    const dir = fixture({ 'README.md': '[License](LICENSE)', LICENSE: 'text' });
    assert.deepEqual(brokenLinks(dir, 'README.md'), []);
  });

  test('a link to a missing file is reported', () => {
    const dir = fixture({ 'README.md': '[Guide](CONTRIBUTING.md)' });
    assert.deepEqual(brokenLinks(dir, 'README.md'), ['README.md links to missing CONTRIBUTING.md']);
  });

  test('an anchor must match a heading in the target file', () => {
    const dir = fixture({
      'README.md':
        '[Sign](GUIDE.md#sign-off-your-commits) [Gone](GUIDE.md#setup) [Top](#hikayehane)',
      'GUIDE.md': '# Guide\n\n## Sign off your commits\n',
    });
    assert.deepEqual(brokenLinks(dir, 'README.md'), [
      'README.md links to missing heading GUIDE.md#setup',
      'README.md links to missing heading README.md#hikayehane',
    ]);
  });

  test('external URLs and mail links are skipped', () => {
    const dir = fixture({
      'README.md': '[Site](https://example.com/missing.md) [Mail](mailto:someone@example.com)',
    });
    assert.deepEqual(brokenLinks(dir, 'README.md'), []);
  });
});

test('the public docs have no broken relative links', () => {
  const rootDocs = readdirSync(root).filter((name) => name.endsWith('.md'));
  const githubDocs = readdirSync(join(root, '.github'), { recursive: true })
    .filter((name) => name.endsWith('.md'))
    .map((name) => join('.github', name));
  const docs = [...rootDocs, ...githubDocs];
  assert.ok(docs.includes('README.md'), 'README.md was not found');
  assert.deepEqual(
    docs.flatMap((doc) => brokenLinks(root, doc)),
    [],
  );
});
