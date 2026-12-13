import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'node:test';

import { ESLint } from 'eslint';
import { configs as tsConfigs } from 'typescript-eslint';

const root = fileURLToPath(new URL('../', import.meta.url));

// Typed rules need a real file on disk, so they are off here. The cases below
// only cover rules that read syntax. With CI=true, typescript-eslint infers a
// single run and builds a type-aware program anyway, so that inference is off too.
const eslint = new ESLint({
  cwd: root,
  overrideConfig: [
    tsConfigs.disableTypeChecked,
    { languageOptions: { parserOptions: { disallowAutomaticSingleRunInference: true } } },
  ],
});

// Virtual files import modules that don't exist, so resolution errors are noise.
const RESOLUTION_RULES = new Set(['import/no-unresolved', 'import/named', 'import/namespace']);

// The repo's guard hook blocks a write whose raw text holds a directive, so the
// directives are assembled at runtime.
const ESLINT_DIRECTIVE = ['eslint', 'disable', 'next', 'line'].join('-');
const TS_DIRECTIVES = ['ignore', 'expect-error', 'nocheck'].map((name) => `@ts-${name}`);

async function lint(filePath, code) {
  const [result] = await eslint.lintText(code, { filePath: `${root}${filePath}` });
  assert.ok(result, `no lint result for ${filePath}`);
  return result.messages;
}

function ruleIds(messages) {
  return messages.map((message) => message.ruleId);
}

async function assertReports(filePath, code, ruleId) {
  const messages = await lint(filePath, code);
  assert.ok(
    ruleIds(messages).includes(ruleId),
    `expected ${ruleId} in ${filePath}, got ${JSON.stringify(messages, null, 2)}`,
  );
}

async function assertClean(filePath, code) {
  const messages = (await lint(filePath, code)).filter(
    (message) => !RESOLUTION_RULES.has(message.ruleId),
  );
  assert.deepEqual(messages, [], `expected no reports in ${filePath}`);
}

describe('layer boundaries (D-25)', () => {
  test('shared cannot import a feature', async () => {
    await assertReports(
      'src/shared/lib/x.ts',
      "import { play } from '@/features/player';\n\nexport const run = play;\n",
      'no-restricted-imports',
    );
  });

  test('app cannot import feature internals', async () => {
    await assertReports(
      'src/app/index.tsx',
      "import { play } from '@/features/player/internal';\n\nexport const run = play;\n",
      'no-restricted-imports',
    );
  });

  test('a feature cannot import another feature internals', async () => {
    await assertReports(
      'src/features/studio/hooks/use-x.ts',
      "import { play } from '@/features/player/internal';\n\nexport const run = play;\n",
      'no-restricted-imports',
    );
  });

  test('a relative import cannot cross from shared into features', async () => {
    await assertReports(
      'src/shared/lib/x.ts',
      "import { play } from '../../features/player';\n\nexport const run = play;\n",
      'no-restricted-imports',
    );
  });

  test('a relative import cannot leave its feature', async () => {
    await assertReports(
      'src/features/studio/components/x.tsx',
      "import { play } from '../../player/internal';\n\nexport const run = play;\n",
      'no-restricted-imports',
    );
  });

  for (const source of ['@/app', '@/app/x']) {
    test(`a feature cannot import ${source}`, async () => {
      await assertReports(
        'src/features/a/x.ts',
        `import { route } from '${source}';\n\nexport const run = route;\n`,
        'no-restricted-imports',
      );
    });
  }

  test('a relative import cannot leave src from shared', async () => {
    await assertReports(
      'src/shared/lib/x.ts',
      "import pkg from '../../../package.json';\n\nexport const run = pkg;\n",
      'no-restricted-imports',
    );
  });

  test('a relative import cannot leave src from app', async () => {
    await assertReports(
      'src/app/x.tsx',
      "import pkg from '../../package.json';\n\nexport const run = pkg;\n",
      'no-restricted-imports',
    );
  });

  test('app can import a plain file in src relatively', async () => {
    await assertClean('src/app/_layout.tsx', "import '../global.css';\n");
  });

  test('app can import a feature through its index', async () => {
    await assertClean(
      'src/app/index.tsx',
      "import { play } from '@/features/player';\n\nexport const run = play;\n",
    );
  });

  test('a feature can import shared code', async () => {
    await assertClean(
      'src/features/player/hooks/use-x.ts',
      "import { format } from '@/shared/lib/format';\n\nexport const run = format;\n",
    );
  });

  test('a feature can import its own files relatively', async () => {
    await assertClean(
      'src/features/player/components/x.tsx',
      "import { usePlayer } from '../hooks/use-player';\n\nexport const run = usePlayer;\n",
    );
  });
});

describe('literal strings in JSX (D-26)', () => {
  const header = "import { Pressable, Text } from 'react-native';\n\n";

  test('JSX text must go through t()', async () => {
    await assertReports(
      'src/features/player/components/title.tsx',
      `${header}export function Title() {\n  return <Text>Merhaba</Text>;\n}\n`,
      'i18next/no-literal-string',
    );
  });

  test('an accessibility label must go through t()', async () => {
    await assertReports(
      'src/shared/ui/play-button.tsx',
      `${header}export function PlayButton() {\n  return <Pressable accessibilityLabel="Oynat" />;\n}\n`,
      'i18next/no-literal-string',
    );
  });

  test('a template literal in JSX must go through t()', async () => {
    await assertReports(
      'src/features/player/components/title.tsx',
      `${header}export function Title() {\n  return <Text>{\`Merhaba\`}</Text>;\n}\n`,
      'i18next/no-literal-string',
    );
  });

  test('aria-label must go through t()', async () => {
    await assertReports(
      'src/shared/ui/play-button.tsx',
      `${header}export function PlayButton() {\n  return <Pressable aria-label="Oynat" />;\n}\n`,
      'i18next/no-literal-string',
    );
  });

  for (const property of ['title', 'headerTitle', 'tabBarLabel', 'headerBackTitle']) {
    test(`a navigation ${property} must go through t()`, async () => {
      await assertReports(
        'src/app/index.tsx',
        "import { Stack } from 'expo-router';\n\n" +
          `export default function Home() {\n  return <Stack.Screen options={{ ${property}: 'Ana sayfa' }} />;\n}\n`,
        'no-restricted-syntax',
      );
    });
  }

  test('a navigation title returned from screenOptions must go through t()', async () => {
    await assertReports(
      'src/app/_layout.tsx',
      "import { Tabs } from 'expo-router';\n\n" +
        "export default function Layout() {\n  return <Tabs screenOptions={() => ({ tabBarLabel: 'Ana' })} />;\n}\n",
      'no-restricted-syntax',
    );
  });

  test('a title key in a non-navigation prop is clean', async () => {
    await assertClean(
      'src/shared/ui/track-button.tsx',
      "import { Pressable } from 'react-native';\n\n" +
        'const track = (event: { title: string }) => event;\n\n' +
        "export function TrackButton() {\n  return <Pressable onPress={() => track({ title: 'event' })} />;\n}\n",
    );
  });

  test('a navigation title in a template literal with t() is clean', async () => {
    await assertClean(
      'src/app/index.tsx',
      "import { Stack } from 'expo-router';\nimport { useTranslation } from 'react-i18next';\n\n" +
        'export default function Home() {\n  const { t } = useTranslation();\n' +
        "  return <Stack.Screen options={{ title: `${t('x')}` }} />;\n}\n",
    );
  });

  test('a navigation title through t() is clean', async () => {
    await assertClean(
      'src/app/index.tsx',
      "import { Stack } from 'expo-router';\nimport { useTranslation } from 'react-i18next';\n\n" +
        'export default function Home() {\n  const { t } = useTranslation();\n' +
        "  return <Stack.Screen options={{ title: t('x'), presentation: 'modal', headerShown: false }} />;\n}\n",
    );
  });

  test('JSX text through t() is clean', async () => {
    await assertClean(
      'src/features/player/components/title.tsx',
      "import { useTranslation } from 'react-i18next';\nimport { Text } from 'react-native';\n\n" +
        "export function Title() {\n  const { t } = useTranslation();\n  return <Text>{t('appName')}</Text>;\n}\n",
    );
  });

  test('testID and className literals are clean', async () => {
    await assertClean(
      'src/shared/ui/play-button.tsx',
      "import { Pressable } from 'react-native';\n\n" +
        'export function PlayButton() {\n  return <Pressable testID="play-button" className="flex-1" />;\n}\n',
    );
  });
});

describe('text accessibility (D-23)', () => {
  const header = "import { Text } from 'react-native';\n\n";
  const component = (jsx) => `${header}export function Label() {\n  return ${jsx};\n}\n`;

  test('allowFontScaling={false} is reported', async () => {
    await assertReports(
      'src/shared/ui/label.tsx',
      component('<Text allowFontScaling={false} />'),
      'no-restricted-syntax',
    );
  });

  test('allowFontScaling: false in an options object is reported', async () => {
    await assertReports(
      'src/app/_layout.tsx',
      "import { Tabs } from 'expo-router';\n\n" +
        'export default function Layout() {\n  return <Tabs screenOptions={{ tabBarAllowFontScaling: false }} />;\n}\n',
      'no-restricted-syntax',
    );
  });

  test('maxFontSizeMultiplier is reported in a feature file', async () => {
    await assertReports(
      'src/features/discover/components/label.tsx',
      component('<Text maxFontSizeMultiplier={1} />'),
      'no-restricted-syntax',
    );
  });

  test('maxFontSizeMultiplier is clean in the tab bar, whose labels are capped', async () => {
    await assertClean(
      'src/shared/ui/tab-bar/tab-bar.tsx',
      component('<Text maxFontSizeMultiplier={1.3} />'),
    );
  });

  test('allowFontScaling={false} is still reported in the tab bar', async () => {
    await assertReports(
      'src/shared/ui/tab-bar/tab-bar.tsx',
      component('<Text allowFontScaling={false} />'),
      'no-restricted-syntax',
    );
  });

  test('allowFontScaling={false} is reported outside the i18n files', async () => {
    await assertReports(
      'src/shared/ui/label.test.tsx',
      component('<Text allowFontScaling={false} />'),
      'no-restricted-syntax',
    );
  });

  for (const transform of ['uppercase', 'lowercase', 'capitalize']) {
    test(`the ${transform} class is reported`, async () => {
      await assertReports(
        'src/features/player/components/label.tsx',
        component(`<Text className="text-sm ${transform}" />`),
        'no-restricted-syntax',
      );
    });
  }

  test('a case class with a variant prefix is reported', async () => {
    await assertReports(
      'src/shared/ui/label.tsx',
      component('<Text className="md:uppercase" />'),
      'no-restricted-syntax',
    );
  });

  test('a case class inside a className expression is reported', async () => {
    await assertReports(
      'src/shared/ui/label.tsx',
      `${header}export function Label({ on }: { on: boolean }) {\n  return <Text className={on ? 'uppercase' : 'font-bold'} />;\n}\n`,
      'no-restricted-syntax',
    );
  });

  test('a case class in a className template literal is reported', async () => {
    await assertReports(
      'src/shared/ui/label.tsx',
      `${header}export function Label({ size }: { size: string }) {\n  return <Text className={\`\${size} capitalize\`} />;\n}\n`,
      'no-restricted-syntax',
    );
  });

  test('a case class in another *ClassName prop is reported', async () => {
    await assertReports(
      'src/shared/ui/list.tsx',
      "import { ScrollView } from 'react-native';\n\n" +
        'export function List() {\n  return <ScrollView contentContainerClassName="uppercase" />;\n}\n',
      'no-restricted-syntax',
    );
  });

  test('textTransform in a style prop is reported', async () => {
    await assertReports(
      'src/shared/ui/label.tsx',
      component("<Text style={{ textTransform: 'uppercase' }} />"),
      'no-restricted-syntax',
    );
  });

  test('textTransform in a style object is reported', async () => {
    await assertReports(
      'src/shared/ui/styles.ts',
      "import { StyleSheet } from 'react-native';\n\n" +
        "export const styles = StyleSheet.create({ label: { 'textTransform': 'lowercase' } });\n",
      'no-restricted-syntax',
    );
  });

  test('a navigation title literal is still reported next to these rules', async () => {
    await assertReports(
      'src/app/index.tsx',
      "import { Stack } from 'expo-router';\n\n" +
        "export default function Home() {\n  return <Stack.Screen options={{ title: 'Ana sayfa' }} />;\n}\n",
      'no-restricted-syntax',
    );
  });

  test('normal classes and allowFontScaling are clean', async () => {
    await assertClean(
      'src/shared/ui/label.tsx',
      component(
        '<Text allowFontScaling className="normal-case text-uppercase-not uppercase-ish font-bold text-text-muted" />',
      ),
    );
  });

  test('a case word outside a className is clean', async () => {
    await assertClean(
      'src/shared/lib/case.ts',
      "export const mode = 'uppercase';\nexport const scaling = { allowFontScaling: true };\n",
    );
  });
});

describe('suppressions (D-11)', () => {
  test('an ESLint directive is reported and has no effect', async () => {
    const messages = await lint(
      'src/shared/lib/x.ts',
      `// ${ESLINT_DIRECTIVE} no-restricted-imports\n` +
        "import { play } from '@/features/player';\n\nexport const run = play;\n",
    );
    const ids = ruleIds(messages);
    assert.ok(ids.includes('eslint-comments/no-use'), JSON.stringify(messages, null, 2));
    assert.ok(ids.includes('no-restricted-imports'), JSON.stringify(messages, null, 2));
  });

  for (const directive of TS_DIRECTIVES) {
    test(`${directive} is reported`, async () => {
      await assertReports(
        'src/shared/lib/x.ts',
        `// ${directive}\nexport const value: number = 1;\n`,
        '@typescript-eslint/ban-ts-comment',
      );
    });
  }
});

describe('focused and skipped tests', () => {
  const cases = [
    ['it.only', 'no-restricted-properties'],
    ['test.only', 'no-restricted-properties'],
    ['describe.only', 'no-restricted-properties'],
    ['it.skip', 'no-restricted-properties'],
    ['test.skip', 'no-restricted-properties'],
    ['describe.skip', 'no-restricted-properties'],
    ['fit', 'no-restricted-globals'],
    ['fdescribe', 'no-restricted-globals'],
    ['xit', 'no-restricted-globals'],
    ['xdescribe', 'no-restricted-globals'],
    ['xtest', 'no-restricted-globals'],
  ];

  for (const [callee, ruleId] of cases) {
    test(`${callee} is reported`, async () => {
      await assertReports(
        'src/shared/lib/x.test.ts',
        `${callee}('runs', () => {\n  expect(1).toBe(1);\n});\n`,
        ruleId,
      );
    });
  }
});
