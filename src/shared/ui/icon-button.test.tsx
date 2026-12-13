import { screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { IconButton } from './icon-button';

describe('IconButton', () => {
  it('is a button named by its label', async () => {
    await renderWithProviders(
      <IconButton icon="tell" accessibilityLabel="tell-label" onPress={jest.fn()} />,
    );

    const button = screen.getByRole('button', { name: 'tell-label' });
    expect(button).toBeOnTheScreen();
    // NativeWind doesn't turn classes into styles under Jest, so check the classes.
    expect(button.props.className).toMatch(/(^|\s)min-h-12(\s|$)/);
    expect(button.props.className).toMatch(/(^|\s)min-w-12(\s|$)/);
  });

  it('calls the handler on press', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await renderWithProviders(
      <IconButton icon="library" accessibilityLabel="library-label" onPress={onPress} />,
    );

    await user.press(screen.getByRole('button', { name: 'library-label' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call the handler when disabled, and says it is disabled', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await renderWithProviders(
      <IconButton icon="signIn" accessibilityLabel="sign-in-label" onPress={onPress} disabled />,
    );

    const button = screen.getByRole('button', { name: 'sign-in-label' });
    await user.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });
});
