import express from 'express';
import * as authController from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { validateObjectId } from '../middleware/authorization.js';
import { noSessionCache, requireSessionOrigin } from '../middleware/sessionCookies.js';
import { refresh, logout } from '../controllers/sessionController.js';
import { createProfileMediaRouter } from './profileMediaRoutes.js';

const {
  registerUser,
  loginUser,
  getUserInfo,
  deleteUser,
  editUser,
  forgotPassword,
  resetPassword,
} = authController;


const router = express.Router();
const loginRateLimit = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });
const resetRateLimit = createRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 });
const resetSubmitRateLimit = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });

router.use(noSessionCache);
router.post('/register', requireSessionOrigin, registerUser);
router.post('/login', requireSessionOrigin, loginRateLimit, loginUser);
router.post('/refresh', requireSessionOrigin, refresh);
router.post('/logout', requireSessionOrigin, logout);
router.post('/forgot-password', resetRateLimit, forgotPassword);
router.post('/reset-password', resetSubmitRateLimit, resetPassword);
router.put('/edit-user', protect, requireSessionOrigin, editUser);
router.get('/get-user', protect, getUserInfo);
router.delete('/:id', protect, requireSessionOrigin, validateObjectId('id'), deleteUser);
router.use(createProfileMediaRouter());

export default router;
