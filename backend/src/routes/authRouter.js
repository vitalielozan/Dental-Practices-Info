import express from 'express';
import * as authController from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { validateObjectId } from '../middleware/authorization.js';

const {
  registerUser,
  loginUser,
  getUserInfo,
  deleteUser,
  editUser,
  updateProfileImage,
  forgotPassword,
  resetPassword,
} = authController;


const router = express.Router();
const loginRateLimit = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });
const resetRateLimit = createRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 });
const resetSubmitRateLimit = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });
const uploadRateLimit = createRateLimiter({ limit: 30, windowMs: 60 * 60 * 1000 });

router.post('/register', registerUser);
router.post('/login', loginRateLimit, loginUser);
router.post('/forgot-password', resetRateLimit, forgotPassword);
router.post('/reset-password', resetSubmitRateLimit, resetPassword);
router.put('/edit-user', protect, editUser);
router.get('/get-user', protect, getUserInfo);
router.delete('/:id', protect, validateObjectId('id'), deleteUser);
router.put('/update-image', protect, updateProfileImage);
router.post('/upload-image', protect, uploadRateLimit, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }
  const imageUrl = `${process.env.SERVER_URL}/uploads/${req.file.filename}`;

  res.status(200).json({ imageUrl });
});

export default router;
