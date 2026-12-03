// Delete retired keys without reading their values. Old versions stored
// authentication data under persist:root and token.
try {
  for (const key of ['persist:root', 'token', 'persist:ui-v2', 'cookieConsent', 'cookiePreferences']) {
    localStorage.removeItem(key);
  }
} catch {
  // Some browser settings make storage unavailable.
}

export function preferredLanguage() {
  try {
    return localStorage.getItem('locale') === 'en' ? 'en' : 'de';
  } catch {
    return 'de';
  }
}

export function saveLanguage(language) {
  try {
    localStorage.setItem('locale', language);
  } catch {
    // The chosen language still applies to the current document.
  }
}
