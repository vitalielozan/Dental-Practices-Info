import mongoose from 'mongoose';
import { appointmentStatuses } from '../services/scheduling.js';

const Schema = mongoose.Schema;

const AppointmentSchema = new Schema(
  {
    patient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    praxis: { type: Schema.Types.ObjectId, ref: 'Praxis', required: true },
    dentist: { type: Schema.Types.ObjectId, ref: 'User' },
    date: { type: Date, required: true },
    status: { type: String, enum: appointmentStatuses, default: 'pending' },
    notes: { type: String, default: '' },
    requestKey: { type: String, select: false },
    statusChangedAt: Date,
    confirmedAt: Date,
    declinedAt: Date,
    cancelledAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

AppointmentSchema.index({ patient: 1, date: 1 });
AppointmentSchema.index({ praxis: 1, date: 1 });
AppointmentSchema.index({ requestKey: 1 }, { unique: true, partialFilterExpression: { requestKey: { $type: 'string' } } });

const Appointment = mongoose.model('Appointment', AppointmentSchema);

export default Appointment;
