import { Router } from 'express';
import { register, login, getMe, addAddress } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { strictAuthLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/register', strictAuthLimiter, register);
router.post('/login', strictAuthLimiter, login);
router.get('/me', protect, getMe);
router.post('/addresses', protect, addAddress);

export default router;
