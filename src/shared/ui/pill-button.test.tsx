import { screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { PillButton } from './pill-button';

describe('PillButton', () => {
  it('is a button named by its label, at least 48 dp tall', async () => {
    await renderWithProviders(<PillButton label="Dinle" onPress={jest.fn()} />);

    const button = screen.getByRole('button', { name: 'Dinle' });
    expect(button).toBeEnabled();
    // NativeWind doesn't turn classes into styles under Jest, so check the class.
    expect(button.props.className).toMatch(/(^|\s)min-h-12(\s|$)/);
  });

  it('calls the handler on press', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await renderWithProviders(<PillButton label="Dinle" icon="signIn" onPress={onPress} />);

    await user.press(screen.getByRole('button', { name: 'Dinle' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is disabled without a handler, and says so', async () => {
    await renderWithProviders(<PillButton label="Giriş yap" />);

    expect(screen.getByRole('button', { name: 'Giriş yap' })).toBeDisabled();
  });
});
