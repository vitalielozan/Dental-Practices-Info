import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import Backend from 'i18next-http-backend';

i18n
  .use(Backend)
  .use(initReactI18next)
  .init({
    lng: localStorage.getItem('locale') || 'en',
    fallbackLng: 'en',

    ns: [
      'about',
      'accessibility',
      'auth',
      'buttons',
      'comments',
      'common',
      'cookies',
      'dentistHome',
      'faq',
      'footer',
      'header',
      'hero',
      'homeCards',
      'notFound',
      'notifications',
      'plans',
      'praxis',
      'praxisForm',
      'privacy',
      'searchBar',
      'signup',
      'sitemap',
      'terms',
      'userAccount',
      'userAppointments',
      'userFavorites',
      'userHome',
      'userPraxen',
      'userPraxis',
      'userSettings',
    ],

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
  localStorage.setItem('locale', lng);
});

export default i18n;
