import { vars } from 'nativewind';
import { useMemo, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { toVars } from './to-vars';
import { defaultTokens, type ColorScheme } from './tokens';
import { ThemeContext, useSystemScheme } from './use-theme';

export interface ThemeRootProps {
  children: ReactNode;
  /** Forces a scheme on this subtree. Defaults to the system scheme. */
  scheme?: ColorScheme;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Sets the `--color-*` variables that the semantic Tailwind classes read, and
 * the hex colors `useTheme` returns, for everything inside it. Nest one to give
 * a subtree a fixed scheme.
 */
export function ThemeRoot({ children, scheme, className, style }: ThemeRootProps) {
  const systemScheme = useSystemScheme();

  const activeScheme = scheme ?? systemScheme;
  const colors = defaultTokens[activeScheme];

  const value = useMemo(() => ({ scheme: activeScheme, colors }), [activeScheme, colors]);
  const variables = useMemo(() => vars(toVars(colors)), [colors]);

  return (
    <ThemeContext.Provider value={value}>
      <View className={className} style={[variables, style]}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}
