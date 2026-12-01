import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole, validateObjectId } from '../middleware/authorization.js';
import {
  createAppointment,
  getAppointmentsByUser,
  getAppointmentsForDentist,
  cancelAppointment,
  changeAppointmentStatus,
} from '../controllers/appointmentController.js';

const router = express.Router();

router.post('/', protect, requireRole('patient'), createAppointment);
router.get('/me', protect, requireRole('patient'), getAppointmentsByUser);
router.get('/dentist', protect, requireRole('dentist'), getAppointmentsForDentist);
router.patch('/:id/status', protect, requireRole('patient', 'dentist'), validateObjectId('id'), changeAppointmentStatus);
router.delete('/:id', protect, requireRole('patient', 'dentist'), validateObjectId('id'), cancelAppointment);

export default router;
