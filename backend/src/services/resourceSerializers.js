import { allowedAppointmentTransitions } from './scheduling.js';

const plain = (value) => value && typeof value.toObject === 'function' ? value.toObject() : value;
const idOf = (value) => value && typeof value === 'object' && value._id ? value._id : value;

export function serializePractice(value) {
  const practice = plain(value);
  if (!practice) return null;
  const detail = practice.praxis || {};
  return {
    _id: practice._id,
    title: practice.title,
    type: practice.type,
    location: practice.location,
    services: practice.services,
    workingHours: (practice.workingHours || []).map(({ day, open, close }) => ({ day, open, close })),
    praxis: {
      description: detail.description,
      address: (detail.address || []).map(({ street, hausNr, zip, city }) => ({ street, hausNr, zip, city })),
      contactEmail: detail.contactEmail,
      contactPhone: detail.contactPhone,
    },
  };
}

export function serializeAppointment(value, role, archived = Boolean(value.praxis?.archivedAt)) {
  const appointment = plain(value);
  const status = appointment.status ?? 'pending';
  const practice = appointment.praxis?.praxis ? {
    _id: appointment.praxis._id, title: appointment.praxis.title, archived,
  } : idOf(appointment.praxis);
  return {
    _id: appointment._id,
    patient: appointment.patient && typeof appointment.patient === 'object' && 'fullName' in appointment.patient
      ? { _id: idOf(appointment.patient), fullName: appointment.patient.fullName }
      : idOf(appointment.patient),
    praxis: practice,
    date: appointment.date,
    status,
    statusChangedAt: appointment.statusChangedAt,
    confirmedAt: appointment.confirmedAt,
    declinedAt: appointment.declinedAt,
    cancelledAt: appointment.cancelledAt,
    completedAt: appointment.completedAt,
    allowedTransitions: allowedAppointmentTransitions(status, appointment.date, role, archived),
  };
}

export function serializeFavorite(value) {
  const favorite = plain(value);
  return {
    _id: favorite._id,
    user: idOf(favorite.user),
    praxisId: idOf(favorite.praxis),
    praxis: favorite.praxis?.praxis && !favorite.praxis.archivedAt ? serializePractice(favorite.praxis) : null,
  };
}

export function serializeComment(value) {
  const comment = plain(value);
  return {
    _id: comment._id,
    text: comment.text,
    rating: comment.rating,
    user: comment.user && typeof comment.user === 'object' && 'fullName' in comment.user
      ? { _id: idOf(comment.user), fullName: comment.user.fullName }
      : { _id: idOf(comment.user) },
    praxis: idOf(comment.praxis),
    createdAt: comment.createdAt,
  };
}
