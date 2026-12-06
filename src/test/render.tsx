import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';

import i18n from '@/shared/i18n';

function Providers({ children }: { children: ReactNode }) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

// RNTL 14's only render option is `wrapper`, which this helper owns.
export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: Providers });
}
