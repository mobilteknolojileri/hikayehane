import { BottomTabBarHeightCallbackContext, type BottomTabBarProps } from 'expo-router/tabs';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';

import { pressTab, type PressTabInput } from './press-tab';
import { TabBar, type TabBarItem } from './tab-bar';

/** What the bar reads from the navigator's tab bar props. */
export interface FloatingTabBarProps {
  state: { index: number; routes: readonly { key: string; name: string }[] };
  emitter: PressTabInput['emitter'];
  navigateToTab: BottomTabBarProps['navigateToTab'];
  insets: { bottom: number };
}

/** Hands the navigator's state to the app's tab bar, and the bar's height back. */
export function FloatingTabBar({ state, emitter, navigateToTab, insets }: FloatingTabBarProps) {
  const { t } = useTranslation();
  const onHeightChange = useContext(BottomTabBarHeightCallbackContext);
  const selectedKey = state.routes[state.index]?.key;
  const tabs: Record<string, Omit<TabBarItem, 'key'>> = {
    '(home)': { label: t('tabs.home'), icon: 'discover' },
    library: { label: t('tabs.library'), icon: 'library' },
    tell: { label: t('tabs.tell'), icon: 'tell' },
    profile: { label: t('tabs.profile'), icon: 'profile' },
  };
  const items = state.routes.flatMap((route) => {
    const tab = tabs[route.name];
    return tab === undefined ? [] : [{ key: route.key, ...tab }];
  });

  return (
    <TabBar
      items={items}
      selectedKey={selectedKey}
      onPress={(key) => {
        pressTab({ emitter, navigateToTab, routeKey: key, selected: key === selectedKey });
      }}
      bottomInset={insets.bottom}
      onHeightChange={(height) => {
        onHeightChange?.(height);
      }}
    />
  );
}
