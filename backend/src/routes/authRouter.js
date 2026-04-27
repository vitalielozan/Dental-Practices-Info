import express from 'express';
import * as authController from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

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

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.put('/edit-user', protect, editUser);
router.get('/get-user', protect, getUserInfo);
router.delete('/:id', protect, deleteUser);
router.put('/update-image', protect, updateProfileImage);
router.post('/upload-image', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }
  const imageUrl = `${process.env.SERVER_URL}/uploads/${req.file.filename}`;

  res.status(200).json({ imageUrl });
});

export default router;
