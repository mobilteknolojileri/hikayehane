import { screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { TellScreen } from './tell-screen';

describe('TellScreen', () => {
  it('invites a story, says everyone listens free, and that telling needs sign-in', async () => {
    await renderWithProviders(<TellScreen />);

    expect(screen.getByRole('header', { name: 'Kendi hikâyeni anlat' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Sesini kaydet, herkes ücretsiz dinlesin. Hikâye anlatmak için giriş yapman gerekir.',
      ),
    ).toBeOnTheScreen();
  });

  it('keeps the sign-in button disabled and says sign-in opens soon', async () => {
    await renderWithProviders(<TellScreen />);

    expect(screen.getByRole('button', { name: 'Giriş yap' })).toBeDisabled();
    expect(screen.getByText('Giriş yakında açılacak.')).toBeOnTheScreen();
  });
});
