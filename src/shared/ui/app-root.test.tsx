import { screen } from '@testing-library/react-native';
import { useFonts } from 'expo-font';
import { useTheme as useNavigationTheme } from 'expo-router';
import { hide } from 'expo-splash-screen';
import { Text, useColorScheme } from 'react-native';

import { reportError } from '@/shared/lib/report-error';
import { renderWithProviders } from '@/test/render';

import { AppRoot } from './app-root';
import { defaultTokens, DISPLAY_FONT } from './theme';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));
jest.mock('expo-splash-screen', () => ({ hide: jest.fn() }));
jest.mock('@/shared/lib/report-error', () => ({ reportError: jest.fn() }));
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(),
}));

/** Shows the navigation theme the app root provides. */
function NavigationThemeProbe() {
  const { dark, colors } = useNavigationTheme();
  return (
    <Text testID="navigation-theme" style={{ backgroundColor: colors.background }}>
      {dark ? 'dark' : 'light'}
    </Text>
  );
}

function renderRoot() {
  return renderWithProviders(
    <AppRoot>
      <Text>app-content</Text>
    </AppRoot>,
  );
}

describe('AppRoot', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useColorScheme).mockReturnValue('light');
  });

  it('loads the display font', async () => {
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderRoot();

    const families = jest.mocked(useFonts).mock.calls.at(-1)?.[0];
    expect(families).toEqual([expect.objectContaining({ fontFamily: DISPLAY_FONT })]);
  });

  it('keeps the splash up and renders nothing while the font loads', async () => {
    jest.mocked(useFonts).mockReturnValue([false, null]);
    await renderRoot();

    expect(screen.queryByText('app-content')).toBeNull();
    expect(hide).not.toHaveBeenCalled();
  });

  it('renders the app and hides the splash once the font is loaded', async () => {
    jest.mocked(useFonts).mockReturnValue([true, null]);
    await renderRoot();

    expect(screen.getByText('app-content')).toBeOnTheScreen();
    expect(hide).toHaveBeenCalledTimes(1);
    expect(reportError).not.toHaveBeenCalled();
  });

  it.each(['light', 'dark'] as const)(
    'gives navigation the %s theme for that system scheme',
    async (scheme) => {
      jest.mocked(useFonts).mockReturnValue([true, null]);
      jest.mocked(useColorScheme).mockReturnValue(scheme);
      await renderWithProviders(
        <AppRoot>
          <NavigationThemeProbe />
        </AppRoot>,
      );

      const probe = screen.getByTestId('navigation-theme');
      expect(probe).toHaveTextContent(scheme);
      expect(probe).toHaveStyle({ backgroundColor: defaultTokens[scheme].bg });
    },
  );

  it('reports a font that fails and goes on with the system font', async () => {
    const error = new Error('font failed');
    jest.mocked(useFonts).mockReturnValue([false, error]);
    await renderRoot();

    expect(screen.getByText('app-content')).toBeOnTheScreen();
    expect(hide).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(error);
  });
});
