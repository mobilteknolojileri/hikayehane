import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { SafeContainer } from '@/shared/ui/safe-container';

export default function HomeScreen() {
  const { t } = useTranslation();

  return (
    <SafeContainer className="items-center justify-center bg-white dark:bg-neutral-900">
      <Stack.Screen options={{ headerShown: false }} />
      <Text className="text-2xl font-semibold text-neutral-900 dark:text-white">
        {t('appName')}
      </Text>
    </SafeContainer>
  );
}
