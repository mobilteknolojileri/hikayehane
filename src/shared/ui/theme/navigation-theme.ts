import {
  DarkTheme,
  DefaultTheme,
  type NativeStackNavigationOptions,
  type Theme as NavigationTheme,
} from 'expo-router';

import { DISPLAY_FONT } from './fonts';
import type { Theme } from './use-theme';

/**
 * React Navigation colors from the tokens, so headers and stack backgrounds
 * match the screens. Headers use `card`, which is the screen background, so
 * they read as part of the page.
 */
export function navigationTheme({ scheme, colors }: Theme): NavigationTheme {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    dark: scheme === 'dark',
    colors: {
      primary: colors.primary,
      background: colors.bg,
      card: colors.bg,
      text: colors.text,
      border: colors.border,
      notification: colors.danger,
    },
  };
}

/** Native stack header and screen colors from the tokens, with titles in the display font. */
export function stackScreenOptions({ colors }: Theme): NativeStackNavigationOptions {
  return {
    headerStyle: { backgroundColor: colors.bg },
    headerTintColor: colors.text,
    headerTitleStyle: { color: colors.text, fontFamily: DISPLAY_FONT, fontWeight: '700' },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: colors.bg },
  };
}
