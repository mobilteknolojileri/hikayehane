import { renderHook, screen } from '@testing-library/react-native';
import type * as NativeWind from 'nativewind';
import { vars } from 'nativewind';
import type { ReactNode } from 'react';
import { Text, useColorScheme } from 'react-native';

import { renderWithProviders } from '@/test/render';

import { ThemeRoot } from './theme-root';
import { toVars } from './to-vars';
import { defaultTokens } from './tokens';
import { useTheme } from './use-theme';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('nativewind', () => ({
  ...jest.requireActual<typeof NativeWind>('nativewind'),
  vars: jest.fn(),
}));

// What the mocked `vars` returns, so the test can find it in the root's style.
const VARS_MARKER = { '--marker': 'vars' };

describe('ThemeRoot', () => {
  beforeEach(() => {
    jest.mocked(useColorScheme).mockReturnValue('light');
    jest.mocked(vars).mockReturnValue(VARS_MARKER);
  });

  it('renders its children', async () => {
    await renderWithProviders(
      <ThemeRoot>
        <Text>inside</Text>
      </ThemeRoot>,
    );

    expect(screen.getByText('inside')).toBeOnTheScreen();
  });

  it("sets the scheme's color variables on its root view, before the given style", async () => {
    await renderWithProviders(
      <ThemeRoot style={{ flex: 1 }}>
        <Text>inside</Text>
      </ThemeRoot>,
    );

    expect(vars).toHaveBeenCalledWith(toVars(defaultTokens.light));
    expect(screen.getByText('inside').parent?.props.style).toEqual([VARS_MARKER, { flex: 1 }]);
  });

  it('gives the default set for the system scheme', async () => {
    jest.mocked(useColorScheme).mockReturnValue('dark');

    const { result } = await renderHook(() => useTheme(), {
      wrapper: ({ children }: { children: ReactNode }) => <ThemeRoot>{children}</ThemeRoot>,
    });

    expect(result.current.scheme).toBe('dark');
    expect(result.current.colors).toEqual(defaultTokens.dark);
  });

  it('forces a scheme on its subtree, whatever the system scheme', async () => {
    const { result } = await renderHook(() => useTheme(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ThemeRoot scheme="dark">{children}</ThemeRoot>
      ),
    });

    expect(result.current.scheme).toBe('dark');
    expect(result.current.colors).toEqual(defaultTokens.dark);
  });
});
