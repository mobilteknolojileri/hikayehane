import { useTranslation } from 'react-i18next';

import { TabStack } from '@/shared/ui';

export default function TellLayout() {
  const { t } = useTranslation();

  return <TabStack title={t('tabs.tell')} />;
}
