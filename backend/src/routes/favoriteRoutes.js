import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/authorization.js';
import {
  toggleFavorite,
  getFavoritesByUser,
} from '../controllers/favoriteController.js';

const router = express.Router();

router.post('/', protect, requireRole('patient'), toggleFavorite);
router.get('/me', protect, requireRole('patient'), getFavoritesByUser);

export default router;
