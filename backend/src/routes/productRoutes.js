import { Router } from 'express';
import { getProducts, getProductBySlug, addProductReview } from '../controllers/productController.js';

const router = Router();

router.get('/', getProducts);
router.get('/:slug', getProductBySlug);
router.post('/:id/reviews', addProductReview);

export default router;
