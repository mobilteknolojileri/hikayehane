import { screen } from '@testing-library/react-native';
import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { Text } from 'react-native';

import { renderWithProviders } from '@/test/render';

import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('shows its title as a heading, its body, and its action', async () => {
    await renderWithProviders(
      <EmptyState
        icon="library"
        title="empty-title"
        body="empty-body"
        action={<Text>empty-action</Text>}
      />,
    );

    expect(screen.getByRole('header', { name: 'empty-title' })).toBeOnTheScreen();
    expect(screen.getByText('empty-body')).toBeOnTheScreen();
    expect(screen.getByText('empty-action')).toBeOnTheScreen();
  });

  it('scrolls when it does not fit, and centers when it does', async () => {
    await renderWithProviders(<EmptyState icon="library" title="empty-title" body="empty-body" />);

    // Large text on a small phone can outgrow the screen, so the content
    // scrolls; `flex-grow` keeps it centered on the full height otherwise.
    const container = screen.getByTestId('empty-state');
    expect(container.type).toBe('RCTScrollView');
    for (const name of ['flex-grow', 'items-center', 'justify-center']) {
      expect(container.props.contentContainerClassName).toMatch(
        new RegExp(`(^|\\s)${name}(\\s|$)`),
      );
    }
  });

  it('leaves room for the tab bar under its content', async () => {
    await renderWithProviders(
      <BottomTabBarHeightContext.Provider value={96}>
        <EmptyState icon="library" title="empty-title" body="empty-body" />
      </BottomTabBarHeightContext.Provider>,
    );

    expect(screen.getByTestId('empty-state').props.contentContainerStyle).toEqual({
      paddingBottom: 128,
    });
  });

  it('draws the title in the display font', async () => {
    await renderWithProviders(<EmptyState icon="library" title="empty-title" body="empty-body" />);

    // NativeWind doesn't turn classes into styles under Jest, so check the class.
    expect(screen.getByRole('header', { name: 'empty-title' }).props.className).toMatch(
      /(^|\s)font-display(\s|$)/,
    );
  });
});
