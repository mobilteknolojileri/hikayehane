import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { type Metrics, SafeAreaProvider } from 'react-native-safe-area-context';

import i18n from '@/shared/i18n';

// The app root gets a SafeAreaProvider from expo-router. Tests get fixed
// metrics so `useSafeAreaInsets` works without a native module.
const TEST_METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, right: 0, bottom: 16, left: 0 },
};

function Providers({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={TEST_METRICS}>
      <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
    </SafeAreaProvider>
  );
}

// RNTL 14's only render option is `wrapper`, which this helper owns.
export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: Providers });
}
