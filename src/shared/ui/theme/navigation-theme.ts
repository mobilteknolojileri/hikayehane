import {
  DarkTheme,
  DefaultTheme,
  type NativeStackNavigationOptions,
  type Theme as NavigationTheme,
} from 'expo-router';
import type { NativeTabsProps } from 'expo-router/native-tabs';
import { Platform } from 'react-native';

import { DISPLAY_FONT } from './fonts';
import type { Theme } from './use-theme';

/**
 * React Navigation colors from the tokens, so headers and stack backgrounds
 * match the screens. Headers and tab bars use `card`, which is the screen
 * background, so the chrome reads as part of the page.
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

type TabBarColors = Required<
  Pick<
    NativeTabsProps,
    | 'backgroundColor'
    | 'tintColor'
    | 'iconColor'
    | 'labelStyle'
    | 'indicatorColor'
    | 'rippleColor'
    | 'badgeBackgroundColor'
    | 'badgeTextColor'
  >
>;

/**
 * Native tab bar colors from the tokens. Android would otherwise take them
 * from the wallpaper. On Android the selected tab sits on a `primary` pill
 * with an `on-primary` icon, which the contrast check holds to 3:1 on the page
 * and 4.5:1 on the pill. iOS draws no pill, so its selected icon is `primary`.
 * The selected label is bold, which shows on iOS only, because Android applies
 * one label weight to every tab.
 */
export function tabBarColors({ colors }: Theme): TabBarColors {
  return {
    backgroundColor: colors.bg,
    tintColor: colors.primary,
    iconColor: {
      default: colors['text-muted'],
      selected: Platform.OS === 'ios' ? colors.primary : colors['on-primary'],
    },
    labelStyle: {
      default: { color: colors['text-muted'] },
      selected: { color: colors.text, fontWeight: '700' },
    },
    indicatorColor: colors.primary,
    rippleColor: colors['primary-soft'],
    badgeBackgroundColor: colors.danger,
    badgeTextColor: colors['on-danger'],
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
