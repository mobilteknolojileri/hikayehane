import { DarkTheme, DefaultTheme } from 'expo-router';

import { DISPLAY_FONT } from './fonts';
import { navigationTheme, stackScreenOptions } from './navigation-theme';
import { defaultTokens } from './tokens';

describe('navigationTheme', () => {
  it('takes every navigation color from the light tokens', () => {
    const colors = defaultTokens.light;

    const theme = navigationTheme({ scheme: 'light', colors });

    expect(theme.dark).toBe(false);
    expect(theme.colors).toEqual({
      primary: colors.primary,
      background: colors.bg,
      card: colors.bg,
      text: colors.text,
      border: colors.border,
      notification: colors.danger,
    });
    expect(theme.fonts).toBe(DefaultTheme.fonts);
  });

  it('marks a dark theme and takes the dark tokens', () => {
    const colors = defaultTokens.dark;

    const theme = navigationTheme({ scheme: 'dark', colors });

    expect(theme.dark).toBe(true);
    expect(theme.colors.background).toBe(colors.bg);
    expect(theme.colors.text).toBe(colors.text);
    expect(theme.fonts).toBe(DarkTheme.fonts);
  });
});

describe.each(['light', 'dark'] as const)('native chrome in the %s scheme', (scheme) => {
  const colors = defaultTokens[scheme];

  it('colors stack headers and screens from the tokens, with titles in the display font', () => {
    expect(stackScreenOptions({ scheme, colors })).toEqual({
      headerStyle: { backgroundColor: colors.bg },
      headerTintColor: colors.text,
      headerTitleStyle: { color: colors.text, fontFamily: DISPLAY_FONT, fontWeight: '700' },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.bg },
    });
  });
});
