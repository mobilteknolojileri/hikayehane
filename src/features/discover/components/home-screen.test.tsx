import { screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { HomeScreen } from './home-screen';

describe('HomeScreen', () => {
  it('shows the app name and says there are no stories yet', async () => {
    await renderWithProviders(<HomeScreen />);

    expect(screen.getByRole('header', { name: 'Hikayehane' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Henüz hikâye yok' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'İlk hikâyeler eklenince burada göreceksin. Hepsini ücretsiz dinleyebilirsin.',
      ),
    ).toBeOnTheScreen();
  });
});
