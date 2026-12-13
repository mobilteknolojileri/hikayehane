import { DarkTheme, DefaultTheme } from 'expo-router';
import { Platform } from 'react-native';

import { DISPLAY_FONT } from './fonts';
import { navigationTheme, stackScreenOptions, tabBarColors } from './navigation-theme';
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

  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('colors the tab bar from the tokens', () => {
    expect(tabBarColors({ scheme, colors })).toEqual({
      backgroundColor: colors.bg,
      tintColor: colors.primary,
      iconColor: { default: colors['text-muted'], selected: colors['on-primary'] },
      labelStyle: {
        default: { color: colors['text-muted'] },
        selected: { color: colors.text, fontWeight: '700' },
      },
      indicatorColor: colors.primary,
      rippleColor: colors['primary-soft'],
      badgeBackgroundColor: colors.danger,
      badgeTextColor: colors['on-danger'],
    });
  });

  it('marks the selected tab by more than a faint pill', () => {
    // The contrast check holds `primary` to 3:1 on `bg` and `on-primary` to
    // 4.5:1 on `primary`, so the pill stands out and the icon reads on it.
    const tabs = tabBarColors({ scheme, colors });

    expect(tabs.indicatorColor).toBe(colors.primary);
    expect(tabs.iconColor).toHaveProperty('selected', colors['on-primary']);
    expect(tabs.labelStyle).toHaveProperty('selected.fontWeight', '700');
  });

  it('draws the selected icon in `primary` on iOS, which has no pill', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');

    expect(tabBarColors({ scheme, colors }).iconColor).toHaveProperty('selected', colors.primary);
  });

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
