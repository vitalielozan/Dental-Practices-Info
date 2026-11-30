import Appointment from '../models/Appointment.js';
import Praxis from '../models/Praxis.js';
import { hasOnlyFields, isObjectId, sameId } from '../middleware/authorization.js';
import { serializeAppointment } from '../services/resourceSerializers.js';
import { PATIENT_FIELDS, serializePatient } from '../services/userSerializer.js';

const escapeRegExp = (value) => value.replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&');

export async function createAppointment(req, res) {
  const { praxisId, praxisTitle, date, notes } = req.body || {};
  if (!hasOnlyFields(req.body, ['praxisId', 'praxisTitle', 'date', 'notes']) ||
    (praxisId !== undefined && !isObjectId(praxisId)) ||
    (praxisTitle !== undefined && (typeof praxisTitle !== 'string' || !praxisTitle.trim())) ||
    (!praxisId && !praxisTitle) ||
    (typeof date !== 'string' || !date.trim() || Number.isNaN(Date.parse(date))) ||
    (notes !== undefined && (typeof notes !== 'string' || notes.length > 2000))) {
    return res.status(400).json({ message: 'Invalid appointment fields' });
  }
  try {
    const praxis = praxisId
      ? await Praxis.findById(praxisId)
      : await Praxis.findOne({ title: new RegExp(`^${escapeRegExp(praxisTitle.trim())}$`, 'i') });
    if (!praxis) return res.status(404).json({ message: 'Praxis not found' });
    const ownerId = praxis.praxis?.user;
    if (!ownerId) return res.status(404).json({ message: 'Praxis not found' });
    const appointment = await Appointment.create({
      patient: req.user._id,
      praxis: praxis._id,
      dentist: ownerId,
      date: new Date(date),
      notes: notes || '',
    });
    res.status(201).json(serializeAppointment(appointment));
  } catch {
    res.status(500).json({ message: 'Error creating appointment' });
  }
}

export async function getAppointmentsByUser(req, res) {
  try {
    const appointments = await Appointment.find({ patient: req.user._id }).populate('praxis');
    res.status(200).json(appointments.map((value) => serializeAppointment(value)));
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
      return serializeAppointment({ ...value, patient: serializePatient(value.patient) });
    }));
  } catch {
    res.status(500).json({ message: 'Error fetching dentist appointments' });
  }
}

export async function deleteAppointment(req, res) {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    const patientOwner = req.user.role === 'patient' && sameId(appointment.patient, req.user._id);
    const dentistOwner = req.user.role === 'dentist' && appointment.praxis &&
      await Praxis.exists({ _id: appointment.praxis, 'praxis.user': req.user._id });
    if (!patientOwner && !dentistOwner) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    const ownership = patientOwner
      ? { patient: req.user._id }
      : { praxis: appointment.praxis };
    const { deletedCount } = await Appointment.deleteOne({ _id: req.params.id, ...ownership });
    if (!deletedCount) return res.status(404).json({ message: 'Appointment not found' });
    res.status(200).json({ message: 'Appointment deleted' });
  } catch {
    res.status(500).json({ message: 'Error deleting appointment' });
  }
}
