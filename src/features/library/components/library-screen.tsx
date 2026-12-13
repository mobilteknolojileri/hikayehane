import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/shared/ui';

/** The listener's saved stories, empty for now. */
export function LibraryScreen() {
  const { t } = useTranslation('library');

  return <EmptyState icon="library" title={t('empty.title')} body={t('empty.body')} />;
}
