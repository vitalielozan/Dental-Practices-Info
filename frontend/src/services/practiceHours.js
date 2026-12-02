export const defaultWeekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export const hoursLocale = (locale) => new Intl.DateTimeFormat(locale, {
  hour: locale === 'de' ? '2-digit' : 'numeric', minute: '2-digit', timeZone: 'UTC',
});

export function formatTime(value, format) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value ?? '')) return value;
  return format.format(new Date(`2000-01-01T${value}:00Z`));
}

export function localDay(value, locale) {
  const day = value.trim().toLowerCase();
  for (let offset = 0; offset < 7; offset++) {
    const date = new Date(Date.UTC(2024, 0, 1 + offset));
    const format = (lang) => date.toLocaleDateString(lang, { weekday: 'long', timeZone: 'UTC' });
    if ([format('de'), format('en')].some((text) => text.toLowerCase() === day)) return format(locale);
  }
  return value;
}
