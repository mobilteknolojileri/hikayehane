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

describe('namespaces', () => {
  function leaves(value: unknown): string[] {
    if (typeof value === 'string') return [value];
    if (typeof value === 'object' && value !== null) return Object.values(value).flatMap(leaves);
    return [];
  }

  it('registers the shell namespaces', () => {
    const i18n = loadI18n(deviceLocale('tr', 'TR'));
    const ns = i18n.options.ns;

    expect(typeof ns === 'string' ? [ns] : [...(ns ?? [])].sort()).toEqual([
      'common',
      'discover',
      'library',
      'profile',
      'studio',
    ]);
  });

  it('names the four tabs', () => {
    const i18n = loadI18n(deviceLocale('tr', 'TR'));

    expect(
      (['home', 'library', 'tell', 'profile'] as const).map((tab) => i18n.t(`tabs.${tab}`)),
    ).toEqual(['Keşfet', 'Kitaplık', 'Anlat', 'Profil']);
  });

  it('spells hikâye with the circumflex in every namespace', () => {
    const i18n = loadI18n(deviceLocale('tr', 'TR'));
    const texts = ['common', 'discover', 'library', 'profile', 'studio'].flatMap((ns) =>
      leaves(i18n.getResourceBundle('tr', ns)),
    );

    expect(texts.length).toBeGreaterThan(0);
    expect(texts.filter((text) => /hikaye/i.test(text) && text !== 'Hikayehane')).toEqual([]);
  });
});
