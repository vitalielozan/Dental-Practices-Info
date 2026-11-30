import Appointment from '../models/Appointment.js';
import Praxis from '../models/Praxis.js';
import { PATIENT_FIELDS, serializePatient } from '../services/userSerializer.js';

export async function createAppointment(req, res) {
  try {
    const { praxisId, praxisTitle, date, notes } = req.body;
    if ((!praxisId && !praxisTitle) || !date) {
      return res.status(400).json({
        message: 'Either praxisId or praxisTitle, and date are required',
      });
    }

    let praxis = null;
    if (praxisId) {
      praxis = await Praxis.findById(praxisId);
    } else if (praxisTitle && praxisTitle.trim()) {
      const title = praxisTitle.trim();
      praxis = await Praxis.findOne({ title: new RegExp(`^${title}$`, 'i') });
    }

    if (!praxis)
      return res
        .status(404)
        .json({ message: 'Praxis not found (by ID or title)' });

    const appointment = await Appointment.create({
      patient: req.user._id,
      praxis: praxis._id,
      dentist: praxis.user,
      date: new Date(date),
      notes: notes || '',
    });

    res.status(201).json(appointment);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error creating appointment', error: error.message });
  }
}

export async function getAppointmentsByUser(req, res) {
  try {
    const userId = req.user._id;
    const appointments = await Appointment.find({ patient: userId }).populate(
      'praxis'
    );
    res.status(200).json(appointments);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error fetching appointments', error: error.message });
  }
}

export async function getAppointmentsForDentist(req, res) {
  if (req.user.role !== 'dentist') {
    return res.status(403).json({ message: 'Dentist account required' });
  }
  try {
    const userId = req.user._id;
    const appointments = await Appointment.find({ dentist: userId })
      .populate('praxis')
      .populate('patient', PATIENT_FIELDS);
    res.status(200).json(appointments.map((appointment) => {
      const value = typeof appointment.toObject === 'function'
        ? appointment.toObject()
        : appointment;
      return { ...value, patient: serializePatient(value.patient) };
    }));
  } catch (error) {
    res.status(500).json({
      message: 'Error fetching dentist appointments',
      error: error.message,
    });
  }
}

export async function deleteAppointment(req, res) {
  try {
    const { id } = req.params;
    const appointment = await Appointment.findById(id);
    if (!appointment)
      return res.status(404).json({ message: 'Appointment not found' });
    // only patient or dentist can delete
    if (
      String(appointment.patient) !== String(req.user._id) &&
      String(appointment.dentist) !== String(req.user._id)
    ) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await appointment.deleteOne();
    res.status(200).json({ message: 'Appointment deleted' });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Error deleting appointment', error: error.message });
  }
}
