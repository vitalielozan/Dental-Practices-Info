import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole, validateObjectId } from '../middleware/authorization.js';
import * as praxisControllers from '../controllers/praxisControllers.js';

const router = express.Router();
const {
  getPraxen,
  addPraxis,
  getPraxis,
  editPraxis,
  archivePraxis,
  getAllUserPraxen,
  getOwnedPraxis,
  searchPraxen,
} = praxisControllers;

router.get('/', getPraxen);
router.get('/search', searchPraxen);
router.get('/user/:id', protect, requireRole('dentist'), validateObjectId('id'), getAllUserPraxen);
router.get('/owned/:id', protect, requireRole('dentist'), validateObjectId('id'), getOwnedPraxis);
router.get('/:id', validateObjectId('id'), getPraxis);
router.post('/', protect, requireRole('dentist'), addPraxis);
router.patch('/:id', protect, requireRole('dentist'), validateObjectId('id'), editPraxis);
router.delete('/:id', protect, requireRole('dentist'), validateObjectId('id'), archivePraxis);

export default router;
