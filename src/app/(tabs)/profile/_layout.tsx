import { useTranslation } from 'react-i18next';

import { TabStack } from '@/shared/ui';

export default function ProfileLayout() {
  const { t } = useTranslation();

  return <TabStack title={t('tabs.profile')} />;
}
