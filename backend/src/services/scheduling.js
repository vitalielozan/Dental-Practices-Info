export const PRACTICE_TIME_ZONE = 'Europe/Berlin';
export const appointmentStatuses = ['pending', 'confirmed', 'declined', 'cancelled', 'completed'];
const berlin = new Intl.DateTimeFormat('sv-SE', {
  timeZone: PRACTICE_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

const wallTime = (instant) => berlin.format(instant).replace(' ', 'T');

export function parseAppointmentDate(value) {
  if (typeof value !== 'string') return null;
  const parsed = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(\.\d{3})?)?(Z|[+-]\d{2}:\d{2})?$/.exec(value);
  if (!parsed) return null;
  const [, minutes, seconds = '00', fraction = '.000', offset] = parsed;
  const local = `${minutes}:${seconds}`;
  const naive = new Date(`${local}${fraction}Z`);
  if (Number.isNaN(+naive) || naive.toISOString().slice(0, 23) !== `${local}${fraction}`) return null;
  if (offset) {
    const instant = new Date(`${local}${fraction}${offset}`);
    return Number.isNaN(+instant) ? null : instant;
  }

  // Sample both sides of any nearby Berlin offset change and round-trip each candidate.
  const offsets = new Set([-86_400_000, 86_400_000].map((delta) => {
    const sample = new Date(+naive + delta);
    return Date.parse(`${wallTime(sample)}${fraction}Z`) - +sample;
  }));
  const matches = [...offsets].map((shift) => new Date(+naive - shift)).filter((instant) => wallTime(instant) === local);
  return matches.length === 1 ? matches[0] : null;
}

export function allowedAppointmentTransitions(status, date, role, archived, now = new Date()) {
  const future = new Date(date) > now;
  if (role === 'patient') return future && ['pending', 'confirmed'].includes(status) ? ['cancelled'] : [];
  if (role !== 'dentist') return [];
  if (status === 'pending') {
    return future ? (archived ? ['declined', 'cancelled'] : ['confirmed', 'declined', 'cancelled']) : ['declined'];
  }
  if (status === 'confirmed') return future ? ['cancelled'] : ['completed'];
  return [];
}
