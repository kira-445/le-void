import { Router } from 'express';
import {
  adminLogin,
  checkAdminPath,
  createProduct,
  deleteAdminNotification,
  deleteProduct,
  getAdminMe,
  getAdminNotifications,
  getAllInquiries,
  getAllOrders,
  getAllProductsAdmin,
  getAllSubscribers,
  getAllUsers,
  getDashboardStats,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  replyToInquiry,
  sendUserNotification,
  streamAdminNotifications,
  updateOrder,
  updateProduct,
} from '../controllers/adminController.js';
import { protectAdmin } from '../middleware/adminMiddleware.js';
import { strictAuthLimiter, adminPathCheckLimiter } from '../middleware/rateLimiter.js';
import { artworkUpload } from '../middleware/uploadMiddleware.js';
import { uploadProductImage } from '../controllers/uploadController.js';

const router = Router();

// Public secret-path check & env-based login (strictly rate limited)
router.post('/verify-path', adminPathCheckLimiter, checkAdminPath);
router.post('/login', strictAuthLimiter, adminLogin);

// Protected Admin endpoints
router.use(protectAdmin);

router.get('/me', getAdminMe);
router.get('/stats', getDashboardStats);

router.get('/orders', getAllOrders);
router.put('/orders/:id', updateOrder);

router.get('/products', getAllProductsAdmin);
router.post('/products/upload-image', artworkUpload.single('image'), uploadProductImage);
router.post('/products', createProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);

router.get('/inquiries', getAllInquiries);
router.put('/inquiries/:id', replyToInquiry);

router.get('/users', getAllUsers);
router.get('/subscribers', getAllSubscribers);

router.get('/notifications', getAdminNotifications);
router.get('/notifications/stream', streamAdminNotifications);
router.post('/notifications/send', sendUserNotification);
router.put('/notifications/read-all', markAllAdminNotificationsRead);
router.put('/notifications/:id/read', markAdminNotificationRead);
router.delete('/notifications/:id', deleteAdminNotification);

export default router;
