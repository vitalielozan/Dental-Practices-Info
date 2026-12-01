import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole, validateObjectId } from '../middleware/authorization.js';
import {
  addFavorite,
  removeFavorite,
  getFavoritesByUser,
} from '../controllers/favoriteController.js';

const router = express.Router();

router.get('/me', protect, requireRole('patient'), getFavoritesByUser);
router.put('/:praxisId', protect, requireRole('patient'), validateObjectId('praxisId'), addFavorite);
router.delete('/:praxisId', protect, requireRole('patient'), validateObjectId('praxisId'), removeFavorite);

export default router;
