import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { SignInCard } from '@/shared/ui';

/** Profile while signed out: the sign-in offer, with its button disabled until auth exists. */
export function ProfileScreen() {
  const { t } = useTranslation('profile');

  return (
    <ScrollView className="flex-1 bg-bg" contentContainerClassName="p-5">
      <SignInCard
        title={t('signIn.title')}
        body={t('signIn.body')}
        actionLabel={t('signIn.action')}
        note={t('signIn.soon')}
      />
    </ScrollView>
  );
}
