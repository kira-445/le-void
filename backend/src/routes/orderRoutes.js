import { Router } from 'express';
import { createCodOrder, getMyOrders } from '../controllers/orderController.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/cod', optionalAuth, createCodOrder);
router.get('/', protect, getMyOrders);

export default router;
