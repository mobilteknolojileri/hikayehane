// Commit rules: D-04 in the owner's decision log, and the commit skill in .claude/skills/commit.
module.exports = {
  extends: ['@commitlint/config-conventional'],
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
    'header-max-length': [2, 'always', 60],
    // Without the blank line, git joins the body into the subject.
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [2, 'always'],
    'body-max-line-length': [2, 'always', 100],
  },
};
