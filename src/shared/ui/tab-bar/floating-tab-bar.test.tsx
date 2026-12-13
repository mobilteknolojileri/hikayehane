import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import { BottomTabBarHeightCallbackContext } from 'expo-router/tabs';

import { renderWithProviders } from '@/test/render';

import { FloatingTabBar } from './floating-tab-bar';

const ROUTES = ['(home)', 'library', 'tell', 'profile'].map((name) => ({
  key: `${name}-1`,
  name,
}));

function setup() {
  const emit = jest.fn(() => ({ defaultPrevented: false }));
  const navigateToTab = jest.fn();
  const onHeightChange = jest.fn();
  const ui = (
    <BottomTabBarHeightCallbackContext.Provider value={onHeightChange}>
      <FloatingTabBar
        state={{ index: 1, routes: ROUTES }}
        emitter={{ emit }}
        navigateToTab={navigateToTab}
        insets={{ bottom: 24 }}
      />
    </BottomTabBarHeightCallbackContext.Provider>
  );
  return { ui, navigateToTab, onHeightChange };
}

describe('FloatingTabBar', () => {
  it('names a tab for each route and selects the current one', async () => {
    const { ui } = setup();
    await renderWithProviders(ui);

    for (const name of ['Keşfet', 'Kitaplık', 'Anlat', 'Profil']) {
      expect(screen.getByRole('button', { name }).props.accessibilityState).toEqual({
        selected: name === 'Kitaplık',
      });
    }
  });

  it('goes to another tab, and stays on the current one', async () => {
    const user = userEvent.setup();
    const { ui, navigateToTab } = setup();
    await renderWithProviders(ui);

    await user.press(screen.getByRole('button', { name: 'Kitaplık' }));
    expect(navigateToTab).not.toHaveBeenCalled();

    await user.press(screen.getByRole('button', { name: 'Anlat' }));
    expect(navigateToTab).toHaveBeenCalledWith('tell-1');
  });

  it("floats above the navigator's bottom inset", async () => {
    const { ui } = setup();
    await renderWithProviders(ui);

    expect(screen.getByTestId('tab-bar')).toHaveStyle({ paddingBottom: 32 });
  });

  it('gives the navigator its height, so screens can leave room for it', async () => {
    const { ui, onHeightChange } = setup();
    await renderWithProviders(ui);

    await fireEvent(screen.getByTestId('tab-bar'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 96 } },
    });

    expect(onHeightChange).toHaveBeenCalledWith(96);
  });
});
