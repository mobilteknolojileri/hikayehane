// Checks that every commit in a range carries a DCO 1.1 sign-off
// (D-88): a `Signed-off-by: Name <email>` trailer that matches the commit's
// author or committer, ignoring case. Run as `node scripts/check-dco.mjs [range]`.
// The default range, `HEAD^1..HEAD^2`, is a pull request's own commits on the
// merge checkout CI makes, so base commits merged into the branch never count.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_RANGE = 'HEAD^1..HEAD^2';
const FIELD = '\x1f';
const RECORD = '\x1e';
const LOG_FORMAT = ['%H', '%an', '%ae', '%cn', '%ce', '%B'].join('%x1f') + '%x1e';
const SIGN_OFF = /^signed-off-by:[ \t]*(.+?)[ \t]*<([^<>\s]+)>[ \t]*$/gim;

/** Every `Signed-off-by: Name <email>` trailer line in a commit message. */
export function signOffs(message) {
  return [...message.matchAll(SIGN_OFF)].map(([, name, email]) => ({ name, email }));
}

function samePerson(a, b) {
  return (
    a.name.trim().toLowerCase() === b.name.trim().toLowerCase() &&
    a.email.trim().toLowerCase() === b.email.trim().toLowerCase()
  );
}

/** Commits from `git log` with {@link LOG_FORMAT}. */
export function parseLog(text) {
  return text
    .split(RECORD)
    .map((record) => record.replace(/^\n/, ''))
    .filter((record) => record !== '')
    .map((record) => {
      const [sha, authorName, authorEmail, committerName, committerEmail, message] =
        record.split(FIELD);
      return {
        sha,
        subject: message.split('\n')[0],
        author: { name: authorName, email: authorEmail },
        committer: { name: committerName, email: committerEmail },
        message,
      };
    });
}

/** One message per commit without a sign-off from its author or committer. */
export function checkCommits(commits) {
  return commits
    .filter(({ author, committer, message }) =>
      signOffs(message).every(
        (person) => !samePerson(person, author) && !samePerson(person, committer),
      ),
    )
    .map(
      ({ sha, subject, author }) =>
        `${sha.slice(0, 12)} ${subject}: no Signed-off-by for ${author.name} <${author.email}>`,
    );
}

// The commits in `range`, or undefined when git can't read it.
function readCommits(range) {
  try {
    const log = execFileSync(
      'git',
      ['log', `--format=${LOG_FORMAT}`, '--end-of-options', range, '--'],
      { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'] },
    );
    return parseLog(log);
  } catch {
    return undefined;
  }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const range = process.argv[2] ?? DEFAULT_RANGE;
  const commits = range.startsWith('-') ? undefined : readCommits(range);
  if (commits === undefined) {
    console.error(
      `"${range}" is not a commit range git can read. Pass one like origin/main..HEAD.`,
    );
    process.exitCode = 1;
  } else {
    const problems = checkCommits(commits);
    if (problems.length > 0) {
      console.error('Commits without a DCO sign-off (see CONTRIBUTING.md):');
      for (const problem of problems) console.error(`- ${problem}`);
      console.error(
        'Fix: git rebase --signoff <base branch>, then git push --force-with-lease to your branch.',
      );
      process.exitCode = 1;
    } else {
      const noun = commits.length === 1 ? 'commit' : 'commits';
      console.log(`${commits.length} ${noun} in ${range} signed off.`);
    }
  }
}
