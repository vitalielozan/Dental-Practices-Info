import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  toggleFavorite,
  getFavoritesByUser,
} from '../controllers/favoriteController.js';

const router = express.Router();

router.post('/', protect, toggleFavorite);
router.get('/me', protect, getFavoritesByUser);

export default router;
