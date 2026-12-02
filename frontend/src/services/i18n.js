import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import Backend from 'i18next-http-backend';

i18n
  .use(Backend)
  .use(initReactI18next)
  .init({
    lng: localStorage.getItem('locale') === 'en' ? 'en' : 'de',
    supportedLngs: ['de', 'en'],
    fallbackLng: { de: ['en'], default: [] },
    ns: ['auth', 'common', 'cookies', 'footer', 'header', 'hero'],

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

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
  localStorage.setItem('locale', lng);
});

export default i18n;
