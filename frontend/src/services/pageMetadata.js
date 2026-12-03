// Shared by the browser and the Express HTML entry point.
const routes = {
  '/': ['DentaFinder', 'DentaFinder', 'DentaFinder ist ein Lern- und Portfolio-Projekt mit einem Zahnarztverzeichnis aus synthetischen Beispielen.', true],
  '/praxen': ['Zahnarztpraxen finden', 'Find dental practices', 'Das Demo-Zahnarztverzeichnis von DentaFinder nach Ort, Postleitzahl oder Leistung durchsuchen.', true],
  '/about': ['Über DentaFinder', 'About DentaFinder', 'Erfahren Sie, wie DentaFinder als Lern- und Portfolio-Projekt eine Zahnarztsuche demonstriert.', true],
  '/faq': ['Häufige Fragen', 'Frequently asked questions', 'Antworten zur Zahnarztsuche, zu Terminanfragen, zum Konto und zu Bewertungen bei DentaFinder.', true],
  '/accessibility': ['Barrierefreiheit', 'Accessibility', 'Informationen zur Bedienung und zum Stand der Barrierefreiheit von DentaFinder.', true],
  '/sitemap': ['Seitenübersicht', 'Site map', 'Übersicht der Seiten von DentaFinder.', true],
  '/contact': ['Kontakt', 'Contact', 'Anlaufstellen für Fragen zur Plattform und zu Terminanfragen.'],
  '/privacy': ['Datenschutzerklärung', 'Privacy policy', 'Informationen zur Verarbeitung von Daten bei DentaFinder.'],
  '/terms': ['Nutzungsbedingungen', 'Terms of use', 'Informationen zur Nutzung der DentaFinder-Plattform.'],
  '/impressum': ['Impressum', 'Legal notice', 'Angaben zum Betreiber von DentaFinder.'],
  '/login': ['Anmelden', 'Sign in', 'Bei DentaFinder anmelden.'],
  '/signup': ['Registrieren', 'Create an account', 'Ein Konto bei DentaFinder erstellen.'],
  '/forgot-password': ['Passwort vergessen', 'Forgot password', 'Einen Link zum Zurücksetzen des Passworts anfordern.'],
  '/reset-password': ['Passwort zurücksetzen', 'Reset password', 'Ein neues Passwort für Ihr DentaFinder-Konto festlegen.'],
  '/patient-home': ['Patientenbereich', 'Patient dashboard'],
  '/patient-appointments': ['Meine Termine', 'My appointments'],
  '/patient-favorites': ['Favoriten', 'Favorites'],
  '/patient-settings': ['Kontoeinstellungen', 'Account settings'],
  '/dentist-dashboard': ['Praxis-Dashboard', 'Dentist dashboard'],
  '/dentist-practices': ['Meine Praxen', 'My practices'],
  '/dentist-appointments': ['Terminanfragen', 'Appointment requests'],
  '/dentist-reviews': ['Bewertungen', 'Reviews'],
  '/dentist-settings': ['Kontoeinstellungen', 'Account settings'],
  '/add-praxis': ['Praxis hinzufügen', 'Add a practice'],
};

const practice = ['Praxisprofil', 'Practice profile'];
const missing = ['Seite nicht gefunden', 'Page not found'];
const fallbackDescription = 'DentaFinder – Lern- und Portfolio-Projekt zur Demonstration einer Zahnarztsuche.';
export const indexablePaths = Object.keys(routes).filter((path) => routes[path][3]);

export function normalizePagePath(path) {
  return path.toLowerCase().replace(/\/+$/, '') || '/';
}

export function pageMetadata(path, language = 'de') {
  const key = normalizePagePath(path);
  const practiceId = /^\/praxis\/([a-f0-9]{24})$/.exec(key)?.[1];
  const content = Object.hasOwn(routes, key) ? routes[key]
    : practiceId ? practice
      : /^\/dentist-praxen\/[^/]+$/.test(key) ? practice
        : /^\/edit-praxis\/[^/]+$/.test(key) ? ['Praxis bearbeiten', 'Edit practice'] : missing;
  const label = content[language === 'en' ? 1 : 0];
  return {
    key, practiceId, known: content !== missing, indexable: Boolean(content[3]),
    title: key === '/' ? label : `${label} | DentaFinder`,
    description: content[2] ?? fallbackDescription,
  };
}
