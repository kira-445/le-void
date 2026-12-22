import { Router } from 'express';
import { artworkUpload } from '../middleware/uploadMiddleware.js';
import { uploadArtwork } from '../controllers/uploadController.js';
import { uploadContactNewsletterLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/artwork', uploadContactNewsletterLimiter, artworkUpload.single('artwork'), uploadArtwork);

export default router;
