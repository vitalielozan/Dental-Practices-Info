import Appointment from '../models/Appointment.js';
import Praxis from '../models/Praxis.js';
import User from '../models/User.js';
import { hasOnlyFields, isObjectId, sameId } from '../middleware/authorization.js';
import { serializeAppointment } from '../services/resourceSerializers.js';
import { PATIENT_FIELDS, serializePatient } from '../services/userSerializer.js';
import { activePractice, withMutationScope } from '../services/practiceLifecycle.js';
import { allowedAppointmentTransitions, appointmentStatuses, parseAppointmentDate } from '../services/scheduling.js';

const escapeRegExp = (value) => value.replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&');

export async function createAppointment(req, res) {
  const { praxisId, praxisTitle, date } = req.body || {};
  const requested = parseAppointmentDate(date);
  if (!hasOnlyFields(req.body, ['praxisId', 'praxisTitle', 'date']) ||
    (praxisId !== undefined && !isObjectId(praxisId)) ||
    (praxisTitle !== undefined && (typeof praxisTitle !== 'string' || !praxisTitle.trim() || praxisTitle.length > 100)) ||
    Boolean(praxisId) === Boolean(praxisTitle)) {
    return res.status(400).json({ message: 'Invalid appointment fields' });
  }
  if (!requested || requested <= new Date()) return invalidTime(res);
  try {
    let id = praxisId;
    if (!id) {
      const matches = await Praxis.find({ ...activePractice, title: new RegExp(`^${escapeRegExp(praxisTitle.trim())}$`, 'i') }).limit(2);
      if (matches.length > 1) return res.status(409).json({ message: 'Select a specific practice' });
      id = matches[0]?._id;
    }
    if (!id) return res.status(404).json({ message: 'Praxis not found' });
    return await withMutationScope('practice', id, async () => {
      const praxis = await Praxis.findOne({ _id: id, ...activePractice });
      const dentist = praxis?.praxis?.user;
      if (!dentist || !await User.exists({ _id: dentist, role: 'dentist' })) {
        return res.status(404).json({ message: 'Praxis not found' });
      }
      const now = new Date();
      if (requested <= now) return invalidTime(res);
      const booking = { patient: req.user._id, praxis: praxis._id, date: requested };
      if (await Appointment.exists({ ...booking, status: { $in: ['pending', 'confirmed', null] } })) return duplicate(res);
      const appointment = await Appointment.create({
        ...booking, dentist, requestKey: `${booking.patient}:${booking.praxis}:${requested.toISOString()}`,
        statusChangedAt: now,
      });
      return res.status(201).json(serializeAppointment(appointment, 'patient'));
    });
  } catch (error) {
    if (error.code === 11000) return duplicate(res);
    res.status(500).json({ message: 'Error creating appointment' });
  }
}

export async function getAppointmentsByUser(req, res) {
  try {
    const appointments = await Appointment.find({ patient: req.user._id }).populate('praxis');
    res.status(200).json(appointments.map((value) => serializeAppointment(value, 'patient')));
  } catch {
    res.status(500).json({ message: 'Error fetching appointments' });
  }
}

export async function getAppointmentsForDentist(req, res) {
  try {
    const practices = await Praxis.find({ 'praxis.user': req.user._id });
    const ids = practices.map((practice) => practice._id);
    const appointments = await Appointment.find({ praxis: { $in: ids } })
      .populate('praxis')
      .populate('patient', PATIENT_FIELDS);
    res.status(200).json(appointments.map((appointment) => {
      const value = typeof appointment.toObject === 'function'
        ? appointment.toObject() : appointment;
      return serializeAppointment({ ...value, patient: serializePatient(value.patient) }, 'dentist');
    }));
  } catch {
    res.status(500).json({ message: 'Error fetching dentist appointments' });
  }
}

const invalidTime = (res) => res.status(400).json({ code: 'INVALID_APPOINTMENT_TIME', message: 'Select an unambiguous future time' });
const duplicate = (res) => res.status(409).json({ code: 'DUPLICATE_APPOINTMENT', message: 'An active request already exists for this time' });

export async function changeAppointmentStatus(req, res) {
  const { status, fromStatus } = req.body || {};
  if (!hasOnlyFields(req.body, ['status', 'fromStatus']) ||
    !appointmentStatuses.includes(status) || !appointmentStatuses.includes(fromStatus)) {
    return res.status(400).json({ message: 'Invalid status fields' });
  }
  return transition(req, res, status, fromStatus);
}

export function cancelAppointment(req, res) {
  return transition(req, res, 'cancelled');
}

async function transition(req, res, target, fromStatus) {
  const missing = () => res.status(404).json({ message: 'Appointment not found' });
  const conflict = () => res.status(409).json({ code: 'APPOINTMENT_CONFLICT', message: 'Appointment status cannot be changed' });
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return missing();
    const patient = req.user.role === 'patient';
    if (patient && !sameId(appointment.patient, req.user._id)) return missing();
    return await withMutationScope('practice', appointment.praxis, async () => {
      const praxis = patient ? null : await Praxis.findOne({ _id: appointment.praxis, 'praxis.user': req.user._id });
      if (!patient && !praxis) return missing();
      const current = appointment.status ?? 'pending';
      if (patient && target !== 'cancelled') return res.status(403).json({ message: 'Not authorized' });
      if (fromStatus && current !== fromStatus) return conflict();
      const now = new Date();
      if (!allowedAppointmentTransitions(current, appointment.date, req.user.role, Boolean(praxis?.archivedAt), now).includes(target)) {
        return conflict();
      }
      const ownership = patient ? { patient: req.user._id } : { praxis: appointment.praxis };
      const status = current === 'pending' ? { $in: ['pending', null] } : current;
      const date = target === 'completed' ? { $lte: now } : target === 'declined' ? undefined : { $gt: now };
      const filter = { _id: req.params.id, ...ownership, status, ...(date && { date }) };
      const change = { $set: { status: target, statusChangedAt: now, [`${target}At`]: now } };
      if (target !== 'confirmed') change.$unset = { requestKey: 1 };
      const updated = await Appointment.findOneAndUpdate(filter, change, { returnDocument: 'after', runValidators: true });
      if (!updated) return conflict();
      return res.json(serializeAppointment(updated, req.user.role, Boolean(praxis?.archivedAt)));
    });
  } catch {
    res.status(500).json({ message: 'Error updating appointment' });
  }
}
