import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

import { defaultTokens, type ColorScheme, type ColorTokens } from './tokens';

export interface Theme {
  scheme: ColorScheme;
  /** The current scheme's colors as hex, for native chrome and icon tints. */
  colors: ColorTokens;
}

/** Set by ThemeRoot. Null outside one. */
export const ThemeContext = createContext<Theme | null>(null);

/** Dark only when the system says dark; light otherwise, including when it's unknown. */
export function useSystemScheme(): ColorScheme {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

/**
 * The colors of the nearest ThemeRoot. Outside a ThemeRoot, the default
 * tokens for the system scheme.
 */
export function useTheme(): Theme {
  const context = useContext(ThemeContext);
  const systemScheme = useSystemScheme();
  return context ?? { scheme: systemScheme, colors: defaultTokens[systemScheme] };
}
