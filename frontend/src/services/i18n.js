import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import Backend from 'i18next-http-backend';
import { preferredLanguage } from './browserPreferences.js';
import resources from 'virtual:shell-translations';

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

i18n
  .use(Backend)
  .use(initReactI18next)
  .init({
    lng: preferredLanguage(),
    supportedLngs: ['de', 'en'],
    fallbackLng: { de: ['en'], default: [] },
    ns: Object.keys(resources.de),
    resources,
    partialBundledLanguages: true,

    defaultNS: 'common',

    backend: {
      loadPath: '/i18n/{{lng}}/{{ns}}.json',
    },

    interpolation: {
      escapeValue: false,
    },

    react: {
      useSuspense: true,
    },
  });

export default i18n;
