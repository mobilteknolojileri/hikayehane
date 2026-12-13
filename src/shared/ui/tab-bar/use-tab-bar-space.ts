import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { useContext } from 'react';

/**
 * The height the floating tab bar covers at the bottom of a tab screen, for
 * the padding of its scroll content. 0 outside the tabs.
 */
export function useTabBarSpace(): number {
  return useContext(BottomTabBarHeightContext) ?? 0;
}
