import { screen, userEvent } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { SignInCard } from './sign-in-card';

const copy = { title: 'card-title', body: 'card-body', actionLabel: 'card-action' };

describe('SignInCard', () => {
  it('shows its title as a heading and its body', async () => {
    await renderWithProviders(<SignInCard {...copy} />);

    expect(screen.getByRole('header', { name: 'card-title' })).toBeOnTheScreen();
    expect(screen.getByText('card-body')).toBeOnTheScreen();
  });

  it('disables the button and shows the note while sign-in is unavailable', async () => {
    await renderWithProviders(<SignInCard {...copy} note="card-note" />);

    expect(screen.getByRole('button', { name: 'card-action' })).toBeDisabled();
    expect(screen.getByText('card-note')).toBeOnTheScreen();
  });

  it('gives the disabled button the note as its hint, so a screen reader reads why', async () => {
    await renderWithProviders(<SignInCard {...copy} note="card-note" />);

    expect(screen.getByRole('button', { name: 'card-action' })).toHaveProp(
      'accessibilityHint',
      'card-note',
    );
  });

  it('signs in on press when a handler is given', async () => {
    const user = userEvent.setup();
    const onSignIn = jest.fn();
    await renderWithProviders(<SignInCard {...copy} onSignIn={onSignIn} note="card-note" />);

    const button = screen.getByRole('button', { name: 'card-action' });
    await user.press(button);

    expect(onSignIn).toHaveBeenCalledTimes(1);
    expect(button.props.accessibilityHint).toBeUndefined();
  });
});
