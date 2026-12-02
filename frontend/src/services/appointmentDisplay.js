export function isUpcomingAppointment(appointment, now) {
  return ['pending', 'confirmed'].includes(appointment.status) && Date.parse(appointment.date) > now;
}

export function appointmentDateFormat(locale) {
  return new Intl.DateTimeFormat(locale, { timeZone: 'Europe/Berlin', dateStyle: 'medium', timeStyle: 'short' });
}
