import { useFonts } from 'expo-font';
import { ThemeProvider } from 'expo-router';
import { hide } from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';

import { reportError } from '@/shared/lib/report-error';

import { FONT_FAMILIES, navigationTheme, ThemeRoot, useTheme } from './theme';

/** The navigation theme and status bar for the nearest ThemeRoot. */
function NavigationChrome({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return (
    <ThemeProvider value={navigationTheme(theme)}>
      {children}
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

/**
 * The app's root: the default tokens for the system scheme, navigation
 * colors from them, and the display font. The app renders once the font is
 * ready, and only then is the splash hidden, so text never flashes in the
 * system font. A font that fails to load falls back to the system font.
 * Call `preventAutoHideAsync` from `expo-splash-screen` at module scope of
 * the root layout, so the splash stays up until this hides it.
 */
export function AppRoot({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts(FONT_FAMILIES);
  const ready = loaded || error !== null;

  useEffect(() => {
    if (error !== null) reportError(error);
  }, [error]);

  useEffect(() => {
    if (ready) hide();
  }, [ready]);

  return (
    <ThemeRoot className="flex-1 bg-bg">
      <NavigationChrome>{ready ? children : null}</NavigationChrome>
    </ThemeRoot>
  );
}
