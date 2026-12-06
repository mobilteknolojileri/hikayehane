import { getLocales, type Locale } from 'expo-localization';
import type { i18n as I18n } from 'i18next';

import type * as I18nModule from './index';

jest.mock('expo-localization', () => ({ getLocales: jest.fn() }));

function deviceLocale(languageCode: string, regionCode: string): Locale {
  return {
    languageTag: `${languageCode}-${regionCode}`,
    languageCode,
    languageScriptCode: null,
    regionCode,
    languageRegionCode: regionCode,
    currencyCode: null,
    currencySymbol: null,
    languageCurrencyCode: null,
    languageCurrencySymbol: null,
    decimalSeparator: null,
    digitGroupingSeparator: null,
    textDirection: 'ltr',
    measurementSystem: 'metric',
    temperatureUnit: 'celsius',
  };
}

function loadI18n(deviceLocaleValue: Locale): I18n {
  jest.mocked(getLocales).mockReturnValue([deviceLocaleValue]);
  let loaded: I18n | undefined;
  jest.isolateModules(() => {
    loaded = jest.requireActual<typeof I18nModule>('./index').default;
  });
  if (loaded === undefined) {
    throw new Error('i18n module did not load');
  }
  return loaded;
}

describe('i18n', () => {
  it('starts in Turkish on a Turkish device, initialized synchronously', () => {
    const i18n = loadI18n(deviceLocale('tr', 'TR'));

    expect(i18n.isInitialized).toBe(true);
    expect(i18n.language).toBe('tr');
  });

  it('falls back to Turkish for another device language', () => {
    const i18n = loadI18n(deviceLocale('en', 'US'));

    expect(i18n.language).toBe('tr');
  });

  it('resolves a known key', () => {
    const i18n = loadI18n(deviceLocale('tr', 'TR'));

    expect(i18n.t('appName')).toBe('Hikayehane');
  });
});
