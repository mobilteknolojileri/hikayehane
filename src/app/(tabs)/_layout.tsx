import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';

import { ICONS, tabBarColors, useTheme } from '@/shared/ui';

export default function TabsLayout() {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <NativeTabs {...tabBarColors(theme)} labelVisibilityMode="labeled">
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Label>{t('tabs.home')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={ICONS.discover.ios} md={ICONS.discover.android} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="library">
        <NativeTabs.Trigger.Label>{t('tabs.library')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={ICONS.library.ios} md={ICONS.library.android} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="tell">
        <NativeTabs.Trigger.Label>{t('tabs.tell')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={ICONS.tell.ios} md={ICONS.tell.android} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>{t('tabs.profile')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={ICONS.profile.ios} md={ICONS.profile.android} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
