import eslintComments from '@eslint-community/eslint-plugin-eslint-comments';
import prettier from 'eslint-config-prettier/flat';
import expoConfig from 'eslint-config-expo/flat.js';
import i18next from 'eslint-plugin-i18next';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import { configs as tsConfigs } from 'typescript-eslint';

const TS_FILES = ['**/*.ts', '**/*.tsx'];
const JS_FILES = ['**/*.js', '**/*.cjs', '**/*.mjs'];

// D-25 layering. Each layer root gets one `no-restricted-imports` block per file
// depth, because a later block replaces the rule's options instead of merging
// them, and only the depth tells how many `../` segments leave the root.
const MAX_DEPTH = 8;

const FEATURE_INTERNALS = '^@/features/[^/]+/.';
const ALIAS_RULES = {
  app: [{ regex: FEATURE_INTERNALS, message: 'Import a feature only through @/features/<name>.' }],
  features: [
    {
      regex: FEATURE_INTERNALS,
      message:
        "Import another feature only through @/features/<name>; use ./ for this feature's own files.",
    },
    { regex: '^@/app(/|$)', message: 'Features must not import app routes.' },
  ],
  shared: [{ regex: '^@/(features|app)(/|$)', message: 'shared must not import features or app.' }],
};

// `n` or more leading `../` segments, with an optional `./` in front.
const up = (n) => `^(\\./)?(\\.\\./){${n},}`;

// Relative imports that leave the layer root at `depth`. A feature root is one
// level deeper than app and shared, so any escape from it lands in another
// feature. From app and shared, an escape may reach plain files in src (such as
// global.css) but not another layer, and never leaves src.
function relativeRules(layer, depth) {
  const message = 'Cross a layer or feature boundary with an @/ import, not ../.';
  if (layer === 'features') return [{ regex: up(depth + 1), message }];
  return [
    { regex: `${up(depth + 1)}(app|features|shared)(/|$)`, message },
    { regex: up(depth + 2), message },
  ];
}

function layerFiles(layer, depth) {
  const base = layer === 'features' ? 'src/features/*' : `src/${layer}`;
  const dirs = '*/'.repeat(depth);
  return depth === MAX_DEPTH ? [`${base}/${dirs}**/*`] : [`${base}/${dirs}*`];
}

const layerBoundaries = ['app', 'features', 'shared'].flatMap((layer) =>
  Array.from({ length: MAX_DEPTH + 1 }, (_, depth) => ({
    files: layerFiles(layer, depth),
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [...ALIAS_RULES[layer], ...relativeRules(layer, depth)].map((pattern) => ({
            ...pattern,
            caseSensitive: true,
          })),
        },
      ],
    },
  })),
);

const FOCUSED_OR_SKIPPED = 'Focused and skipped tests are banned; fix or delete the test.';

// Navigation options carry visible titles. The i18n rule skips every attribute
// outside its include list, and adding `options` there would also flag values
// such as `presentation: 'modal'`, so these keys get their own selector. It
// covers only `options` and `screenOptions`, and only template literals without
// expressions. Options built in a variable outside the JSX are not caught.
const NAV_TITLE_KEYS = '/^(title|headerTitle|tabBarLabel|headerBackTitle)$/';
const NAV_TITLE_LITERAL =
  'JSXAttribute[name.name=/^(options|screenOptions)$/] ' +
  `Property[key.name=${NAV_TITLE_KEYS}] > ` +
  ':matches(Literal[value=/\\S/], TemplateLiteral[expressions.length=0]).value';

// D-23: text follows the user's font size and keeps the case it was written in.
// A case transform turns `i` into `I` instead of `İ` and makes screen readers
// spell words out. Class checks cover string and template literals inside a
// `className` or `*ClassName` prop; classes built in a variable outside the JSX
// are not caught.
const FONT_SCALING = '/^(allowFontScaling|[a-zA-Z]+AllowFontScaling)$/';
const CLASS_PROP = 'JSXAttribute[name.name=/^(className|[a-zA-Z]+ClassName)$/]';
const CASE_CLASS = '/(^|\\s)([\\w-]+:)*!?(uppercase|lowercase|capitalize)(\\s|$)/';
const TEXT_A11Y_SYNTAX = [
  {
    selector:
      `:matches(JSXAttribute[name.name=${FONT_SCALING}] > JSXExpressionContainer, ` +
      `Property[key.name=${FONT_SCALING}]) > Literal[value=false]`,
    message: 'Text must scale with the system font size; remove allowFontScaling false.',
  },
  {
    selector: `${CLASS_PROP} :matches(Literal[value=${CASE_CLASS}], TemplateElement[value.raw=${CASE_CLASS}])`,
    message: 'Write text in sentence case; case classes break Turkish İ and screen readers.',
  },
  {
    selector: ':matches(Property[key.name="textTransform"], Property[key.value="textTransform"])',
    message: 'Write text in sentence case; textTransform breaks Turkish İ and screen readers.',
  },
];

// D-59: the tab bar's labels stop growing at 1.3 times. Nowhere else may cap text.
const FONT_CAP = '/^(maxFontSizeMultiplier|[a-zA-Z]+MaxFontSizeMultiplier)$/';
const FONT_CAP_SYNTAX = {
  selector: `:matches(JSXAttribute[name.name=${FONT_CAP}], Property[key.name=${FONT_CAP}])`,
  message: 'Text must follow the system font size; only the tab bar caps it (D-59).',
};
const TAB_BAR_FILES = ['src/shared/ui/tab-bar/**/*.tsx'];

const NAV_TITLE_SYNTAX = {
  selector: NAV_TITLE_LITERAL,
  message: 'Navigation titles are visible text; pass them through t().',
};

export default defineConfig([
  globalIgnores([
    'node_modules/**',
    '.expo/**',
    'dist/**',
    'coverage/**',
    'android/**',
    'ios/**',
    'docs/private/**',
    'docs/analysis/**',
  ]),
  expoConfig,
  {
    files: TS_FILES,
    extends: [tsConfigs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/only-throw-error': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/prefer-promise-reject-errors': 'error',
      '@typescript-eslint/use-unknown-in-catch-callback-variable': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-check': true, 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true },
      ],
    },
  },
  { files: JS_FILES, extends: [tsConfigs.disableTypeChecked] },
  {
    // Node code: repo scripts, Claude hooks, and root config files.
    files: ['scripts/**/*.mjs', '.claude/hooks/**/*.mjs', '*.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['*.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    // D-11: no directive comment takes effect, and each one is an error.
    plugins: { 'eslint-comments': eslintComments },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'off' },
    rules: { 'eslint-comments/no-use': ['error', { allow: [] }] },
  },
  {
    rules: {
      'no-restricted-properties': [
        'error',
        ...['it', 'test', 'describe'].flatMap((object) =>
          ['only', 'skip'].map((property) => ({ object, property, message: FOCUSED_OR_SKIPPED })),
        ),
      ],
      'no-restricted-globals': [
        'error',
        ...['fit', 'fdescribe', 'xit', 'xdescribe', 'xtest'].map((name) => ({
          name,
          message: FOCUSED_OR_SKIPPED,
        })),
      ],
    },
  },
  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    rules: { 'no-restricted-syntax': ['error', ...TEXT_A11Y_SYNTAX, FONT_CAP_SYNTAX] },
  },
  {
    // D-26: visible text and accessibility text go through t().
    files: ['src/app/**/*.tsx', 'src/features/**/*.tsx', 'src/shared/**/*.tsx'],
    ignores: ['**/*.test.tsx', '**/__tests__/**'],
    plugins: { i18next },
    rules: {
      'i18next/no-literal-string': [
        'error',
        {
          mode: 'jsx-only',
          'should-validate-template': true,
          'jsx-attributes': {
            include: [
              'accessibilityLabel',
              'accessibilityHint',
              'aria-label',
              'placeholder',
              'title',
              'label',
            ],
          },
        },
      ],
      // This block replaces the options above, so it repeats the D-23 selectors.
      'no-restricted-syntax': ['error', ...TEXT_A11Y_SYNTAX, FONT_CAP_SYNTAX, NAV_TITLE_SYNTAX],
    },
  },
  {
    // D-59: the same rules for the tab bar, without the font cap ban.
    files: TAB_BAR_FILES,
    rules: { 'no-restricted-syntax': ['error', ...TEXT_A11Y_SYNTAX, NAV_TITLE_SYNTAX] },
  },
  ...layerBoundaries,
  prettier,
]);
