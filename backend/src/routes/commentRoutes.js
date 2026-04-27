import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import * as commentController from '../controllers/commentController.js';

const router = express.Router();

const { getCommentsByPraxis, createComment, updateComment, deleteComment } =
  commentController;

router.get('/:praxisId', getCommentsByPraxis);

router.post('/', protect, createComment);

router.patch('/:commentId', protect, updateComment);

router.delete('/:commentId', protect, deleteComment);

export default router;
