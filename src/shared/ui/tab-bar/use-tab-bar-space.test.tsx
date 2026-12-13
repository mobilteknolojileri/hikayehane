import { renderHook } from '@testing-library/react-native';
import { BottomTabBarHeightContext } from 'expo-router/tabs';
import type { ReactNode } from 'react';

import { useTabBarSpace } from './use-tab-bar-space';

describe('useTabBarSpace', () => {
  it('is 0 outside the tabs', async () => {
    const { result } = await renderHook(() => useTabBarSpace());

    expect(result.current).toBe(0);
  });

  it('is the height the tab bar reported', async () => {
    const { result } = await renderHook(() => useTabBarSpace(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <BottomTabBarHeightContext.Provider value={96}>
          {children}
        </BottomTabBarHeightContext.Provider>
      ),
    });

    expect(result.current).toBe(96);
  });
});
