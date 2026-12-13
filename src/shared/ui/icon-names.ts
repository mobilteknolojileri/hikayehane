import type { AndroidSymbol, SFSymbol } from 'expo-symbols';

export interface PlatformSymbol {
  /** An SF Symbol name. */
  ios: SFSymbol;
  /** A Material Symbols name. The Android font is outlined only, so there are no filled variants. */
  android: AndroidSymbol;
}

/** The app's icons, by meaning. */
export const ICONS = {
  // Tabs
  discover: { ios: 'safari', android: 'explore' },
  library: { ios: 'books.vertical', android: 'library_books' },
  tell: { ios: 'mic', android: 'mic' },
  profile: { ios: 'person.crop.circle', android: 'account_circle' },

  // Account
  signIn: { ios: 'person.crop.circle.badge.plus', android: 'login' },
} as const satisfies Record<string, PlatformSymbol>;

export type IconName = keyof typeof ICONS;
