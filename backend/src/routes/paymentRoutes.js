import { Router } from 'express';
import {
  cancelPendingQrPayment,
  confirmQrPayment,
  initiateQrPayment,
} from '../controllers/paymentController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/initiate', optionalAuth, initiateQrPayment);
router.post('/confirm', optionalAuth, confirmQrPayment);
router.delete('/pending/:orderId', optionalAuth, cancelPendingQrPayment);

export default router;
