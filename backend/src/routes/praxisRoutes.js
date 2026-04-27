import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import * as praxisControllers from '../controllers/praxisControllers.js';

const router = express.Router();
const {
  getPraxen,
  addPraxis,
  getPraxis,
  editPraxis,
  deletePraxis,
  getAllUserPraxen,
} = praxisControllers;

router.get('/', getPraxen);
router.get('/:id', getPraxis);
router.get('/user/:id', protect, getAllUserPraxen);
router.post('/', protect, addPraxis);
router.patch('/:id', protect, editPraxis);
router.delete('/:id', protect, deletePraxis);

export default router;
