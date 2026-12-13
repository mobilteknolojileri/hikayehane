import { screen } from '@testing-library/react-native';
import { BottomTabBarHeightContext } from 'expo-router/tabs';

import { renderWithProviders } from '@/test/render';

import { ProfileScreen } from './profile-screen';

describe('ProfileScreen', () => {
  it('asks to sign in to tell a story, and says listening needs no account', async () => {
    await renderWithProviders(<ProfileScreen />);

    expect(
      screen.getByRole('header', { name: 'Hikâye anlatmak için giriş yap' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Dinlemek için hesap gerekmez. Giriş yaparsan kitaplığını başka telefonda da görürsün.',
      ),
    ).toBeOnTheScreen();
  });

  it('leaves room for the tab bar under its content', async () => {
    await renderWithProviders(
      <BottomTabBarHeightContext.Provider value={96}>
        <ProfileScreen />
      </BottomTabBarHeightContext.Provider>,
    );

    expect(screen.getByTestId('profile-screen').props.contentContainerStyle).toEqual({
      paddingBottom: 116,
    });
  });

  it('keeps the sign-in button disabled and says sign-in opens soon', async () => {
    await renderWithProviders(<ProfileScreen />);

    expect(screen.getByRole('button', { name: 'Giriş yap' })).toBeDisabled();
    expect(screen.getByText('Giriş yakında açılacak.')).toBeOnTheScreen();
  });
});
