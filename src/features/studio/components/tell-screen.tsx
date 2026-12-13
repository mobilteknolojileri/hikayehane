import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { EmptyState, PillButton } from '@/shared/ui';

/**
 * The Tell intro. Recording needs sign-in, and both come in later tasks, so
 * the sign-in button shows disabled, as on Profile, with a note that sign-in
 * opens soon.
 */
export function TellScreen() {
  const { t } = useTranslation('studio');

  return (
    <EmptyState
      icon="tell"
      title={t('intro.title')}
      body={t('intro.body')}
      action={
        <View className="items-center gap-3">
          <PillButton label={t('intro.action')} icon="signIn" accessibilityHint={t('intro.soon')} />
          <Text className="text-center text-sm text-text-muted">{t('intro.soon')}</Text>
        </View>
      }
    />
  );
}
