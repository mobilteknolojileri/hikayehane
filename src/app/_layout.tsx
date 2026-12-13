import '../global.css';
import '@/shared/i18n';

import { Stack } from 'expo-router';
import { preventAutoHideAsync } from 'expo-splash-screen';

import { reportError } from '@/shared/lib/report-error';
import { AppRoot } from '@/shared/ui';

// At module scope, before the first render: AppRoot hides the splash once the font is ready.
void preventAutoHideAsync().catch(reportError);

export default function RootLayout() {
  return (
    <AppRoot>
      <Stack screenOptions={{ headerShown: false }} />
    </AppRoot>
  );
}
