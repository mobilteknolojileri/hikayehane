import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { renderWithProviders } from '@/test/render';

import { createSafeContainer, SafeContainer } from './safe-container';

describe('SafeContainer', () => {
  it('renders its children', async () => {
    await renderWithProviders(
      <SafeContainer>
        <Text>inside</Text>
      </SafeContainer>,
    );

    expect(screen.getByText('inside')).toBeOnTheScreen();
  });

  it('does not warn when used alone', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    await renderWithProviders(
      <SafeContainer edges={['top']}>
        <Text>inside</Text>
      </SafeContainer>,
    );

    expect(warn).not.toHaveBeenCalled();
  });

  it('warns once in development when nested inside another SafeContainer', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    await renderWithProviders(
      <SafeContainer>
        <SafeContainer>
          <Text>inside</Text>
        </SafeContainer>
      </SafeContainer>,
    );

    expect(screen.getByText('inside')).toBeOnTheScreen();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('SafeContainer'));
  });
});

describe('createSafeContainer', () => {
  it('stays silent outside development, even when nested', async () => {
    const warn = jest.fn();
    const ProductionSafeContainer = createSafeContainer(false, warn);

    await renderWithProviders(
      <ProductionSafeContainer>
        <ProductionSafeContainer>
          <Text>inside</Text>
        </ProductionSafeContainer>
      </ProductionSafeContainer>,
    );

    expect(screen.getByText('inside')).toBeOnTheScreen();
    expect(warn).not.toHaveBeenCalled();
  });
});
