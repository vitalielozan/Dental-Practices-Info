import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole, validateBodyObjectId, validateObjectId } from '../middleware/authorization.js';
import * as commentController from '../controllers/commentController.js';

const router = express.Router();
const requireCommentRole = requireRole('patient', 'dentist');

const { getCommentsByPraxis, createComment, updateComment, deleteComment } =
  commentController;

router.get('/:praxisId', validateObjectId('praxisId'), getCommentsByPraxis);

router.post('/', protect, requireCommentRole, validateBodyObjectId('praxisId'), createComment);

router.patch('/:commentId', protect, requireCommentRole, validateObjectId('commentId'), updateComment);

router.delete('/:commentId', protect, requireCommentRole, validateObjectId('commentId'), deleteComment);

export default router;
