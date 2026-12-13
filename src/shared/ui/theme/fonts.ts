import type { FontFamilyDefinition } from 'expo-font';

/**
 * The display font for titles, the brand, and cover art. Body text stays in
 * the system font. `tailwind.config.js` maps `font-display` to the same name.
 */
export const DISPLAY_FONT = 'Figtree';

/**
 * Loaded once at the root with `useFonts`, because the config plugin doesn't
 * work in Expo Go. A variable font: leaving `weight` unset keeps its whole
 * `wght` axis on Android, so `fontWeight` picks the matching instance.
 */
export const FONT_FAMILIES: FontFamilyDefinition[] = [
  {
    fontFamily: DISPLAY_FONT,
    fontDefinitions: [{ path: require<number>('../../../../assets/fonts/Figtree/Figtree.ttf') }],
  },
];
