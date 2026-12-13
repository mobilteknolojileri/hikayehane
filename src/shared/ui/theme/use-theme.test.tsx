import { renderHook } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';

import { defaultTokens } from './tokens';
import { useTheme } from './use-theme';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(),
}));

describe('useTheme without a ThemeRoot', () => {
  it('returns the dark set for a dark system scheme', async () => {
    jest.mocked(useColorScheme).mockReturnValue('dark');

    const { result } = await renderHook(() => useTheme());

    expect(result.current.scheme).toBe('dark');
    expect(result.current.colors).toEqual(defaultTokens.dark);
  });

  it('returns the light set for a light system scheme', async () => {
    jest.mocked(useColorScheme).mockReturnValue('light');

    const { result } = await renderHook(() => useTheme());

    expect(result.current.scheme).toBe('light');
    expect(result.current.colors).toEqual(defaultTokens.light);
  });

  it('falls back to the light set when the system scheme is unknown', async () => {
    jest.mocked(useColorScheme).mockReturnValue(null);

    const { result } = await renderHook(() => useTheme());

    expect(result.current.scheme).toBe('light');
    expect(result.current.colors).toEqual(defaultTokens.light);
  });
});
