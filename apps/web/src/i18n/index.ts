// SETUP-05: the one i18next instance. Strings are bundled, so nothing is fetched at runtime.
// RU-05: `en` is bundled; `ru` is added by `./language.ts` from a lazy chunk when it is chosen.
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from './namespaces';

i18next.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  supportedLngs: ['en', 'ru'],
  ns: Object.keys(en),
  defaultNS: 'common',
  resources: { en },
  interpolation: { escapeValue: false },
  initAsync: false,
});

export default i18next;
