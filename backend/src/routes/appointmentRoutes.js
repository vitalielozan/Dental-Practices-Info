import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createAppointment,
  getAppointmentsByUser,
  getAppointmentsForDentist,
  deleteAppointment,
} from '../controllers/appointmentController.js';

const router = express.Router();

router.post('/', protect, createAppointment);
router.get('/me', protect, getAppointmentsByUser);
router.get('/dentist', protect, getAppointmentsForDentist);
router.delete('/:id', protect, deleteAppointment);

export default router;
