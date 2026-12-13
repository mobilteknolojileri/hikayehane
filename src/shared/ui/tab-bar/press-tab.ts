import type { BottomTabBarProps } from 'expo-router/tabs';

export interface PressTabInput {
  emitter: { emit: (event: TabPressEvent) => { defaultPrevented: boolean } };
  navigateToTab: BottomTabBarProps['navigateToTab'];
  routeKey: string;
  selected: boolean;
}

interface TabPressEvent {
  type: 'tabPress';
  target: string;
  canPreventDefault: true;
}

/**
 * A tab press the way Expo Router's own tab bar handles it: announce
 * `tabPress`, which a tab's stack uses to pop to its first screen, then switch
 * unless a listener prevented it.
 */
export function pressTab({ emitter, navigateToTab, routeKey, selected }: PressTabInput) {
  const event = emitter.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true });
  if (!selected && !event.defaultPrevented) navigateToTab(routeKey);
}
