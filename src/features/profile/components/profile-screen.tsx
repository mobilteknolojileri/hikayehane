import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { SignInCard, useTabBarSpace } from '@/shared/ui';

/** Profile while signed out: the sign-in offer, with its button disabled until auth exists. */
export function ProfileScreen() {
  const { t } = useTranslation('profile');
  const tabBarSpace = useTabBarSpace();

  return (
    <ScrollView
      testID="profile-screen"
      className="flex-1 bg-bg"
      contentContainerClassName="px-5 pt-5"
      contentContainerStyle={{ paddingBottom: 20 + tabBarSpace }}
    >
      <SignInCard
        title={t('signIn.title')}
        body={t('signIn.body')}
        actionLabel={t('signIn.action')}
        note={t('signIn.soon')}
      />
    </ScrollView>
  );
}
