import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import common from './locales/tr/common.json';
import discover from './locales/tr/discover.json';
import library from './locales/tr/library.json';
import profile from './locales/tr/profile.json';
import studio from './locales/tr/studio.json';

export const defaultNS = 'common';
export const resources = { tr: { common, discover, library, profile, studio } } as const;

const supportedLanguages = ['tr'] as const;
type SupportedLanguage = (typeof supportedLanguages)[number];
const fallbackLanguage: SupportedLanguage = 'tr';

function deviceLanguage(): SupportedLanguage {
  const code = getLocales()[0].languageCode;
  return supportedLanguages.find((language) => language === code) ?? fallbackLanguage;
}

// Resources are bundled and `initAsync: false` makes init finish synchronously,
// so the first render and tests never show raw keys. The app owns its instance;
// import it from here, never the global `i18next` default.
const i18n = createInstance();

void i18n.use(initReactI18next).init({
  lng: deviceLanguage(),
  fallbackLng: fallbackLanguage,
  supportedLngs: supportedLanguages,
  resources,
  defaultNS,
  ns: Object.keys(resources.tr),
  initAsync: false,
  interpolation: { escapeValue: false },
});

export default i18n;
