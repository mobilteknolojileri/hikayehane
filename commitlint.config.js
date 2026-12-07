// Commit rules: D-04 in the owner's decision log, and the commit skill in .claude/skills/commit.

// D-04: a header fits in 60 characters, or 100 when the scope is deps, for Renovate's titles.
function headerMaxLengthByScope({ header, scope }, _when, { max, scopes }) {
  const limit = scopes[scope] ?? max;
  const length = (header ?? '').length;
  return [
    length <= limit,
    `header must not be longer than ${limit} characters, current length is ${length}`,
  ];
}

module.exports = {
  extends: ['@commitlint/config-conventional'],
  // Off, so fixup!, merge, revert, and version messages face every rule like any other.
  defaultIgnores: false,
  plugins: [{ rules: { 'header-max-length-by-scope': headerMaxLengthByScope } }],
  rules: {
    'scope-empty': [2, 'never'],
    'scope-enum': [
      2,
      'always',
      [
        'app',
        'player',
        'studio',
        'library',
        'discover',
        'requests',
        'profile',
        'moderation',
        'auth',
        'db',
        'api',
        'storage',
        'i18n',
        'ui',
        'ci',
        'deps',
        'repo',
        'docs',
        'release',
      ],
    ],
    'header-max-length': [0],
    'header-max-length-by-scope': [2, 'always', { max: 60, scopes: { deps: 100 } }],
    // Without the blank line, git joins the body into the subject.
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [2, 'always'],
    'body-max-line-length': [2, 'always', 100],
  },
};
