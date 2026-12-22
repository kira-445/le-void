import { Router } from 'express';
import {
  getMyInquiries,
  replyToMyInquiry,
  submitInquiry,
  subscribeNewsletter,
} from '../controllers/contactController.js';
import { uploadContactNewsletterLimiter } from '../middleware/rateLimiter.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/contact', uploadContactNewsletterLimiter, optionalAuth, submitInquiry);
router.post('/newsletter', uploadContactNewsletterLimiter, subscribeNewsletter);
router.get('/inquiries/mine', protect, getMyInquiries);
router.post('/inquiries/:id/reply', protect, replyToMyInquiry);

export default router;
