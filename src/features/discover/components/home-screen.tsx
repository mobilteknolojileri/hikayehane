import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { EmptyState, SafeContainer } from '@/shared/ui';

/** Home draws its own top: the app name over the list of stories, empty for now. */
export function HomeScreen() {
  const { t } = useTranslation();
  const { t: tDiscover } = useTranslation('discover');

  return (
    <SafeContainer edges={['top']} className="bg-bg">
      <Text
        accessibilityRole="header"
        className="px-5 pt-4 font-display text-display font-extrabold text-text"
      >
        {t('appName')}
      </Text>
      <EmptyState icon="discover" title={tDiscover('empty.title')} body={tDiscover('empty.body')} />
    </SafeContainer>
  );
}
