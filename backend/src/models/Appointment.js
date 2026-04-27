import mongoose from 'mongoose';

const Schema = mongoose.Schema;

const AppointmentSchema = new Schema(
  {
    patient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    praxis: { type: Schema.Types.ObjectId, ref: 'Praxis', required: true },
    dentist: { type: Schema.Types.ObjectId, ref: 'User' },
    date: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

const Appointment = mongoose.model('Appointment', AppointmentSchema);

export default Appointment;
