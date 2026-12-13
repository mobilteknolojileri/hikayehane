import { screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { LibraryScreen } from './library-screen';

describe('LibraryScreen', () => {
  it('says added stories appear here, without the word for recording', async () => {
    await renderWithProviders(<LibraryScreen />);

    expect(screen.getByRole('header', { name: 'Kitaplığın boş' })).toBeOnTheScreen();
    expect(screen.getByText('Kitaplığına eklediğin hikâyeler burada durur.')).toBeOnTheScreen();
  });
});
