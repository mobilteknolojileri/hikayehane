import { screen } from '@testing-library/react-native';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import i18n from '@/shared/i18n';

import { renderWithProviders } from './render';

function Probe() {
  const { t } = useTranslation();
  return (
    <View className="flex-1 items-center bg-white dark:bg-neutral-900">
      <Text className="text-2xl font-semibold">{t('appName')}</Text>
    </View>
  );
}

describe('renderWithProviders', () => {
  it('renders a className element without crashing and shows t() text', async () => {
    await renderWithProviders(<Probe />);

    expect(screen.getByText(i18n.t('appName'))).toBeOnTheScreen();
  });
});
