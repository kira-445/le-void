import Product from '../models/Product.js';
import { notifyAdmin } from '../utils/notificationHub.js';

const CATEGORY_MAP = {
  apparel: 'Apparel',
  'graphic-apparel': 'Apparel',
  drinkware: 'Drinkware',
  'custom-drinkware': 'Drinkware',
  'wall-art': 'Wall Art',
  'art-prints': 'Wall Art',
  posters: 'Wall Art',
  accessories: 'Accessories',
  'tote-bags': 'tote-bags',
  'phone-cases': 'phone-cases',
  'home-living': 'Home & Living',
  'home-and-living': 'Home & Living',
  gifts: 'Gifts',
  'personalised-gifts': 'Gifts',
};

export const getProducts = async (req, res, next) => {
  try {
    const {
      categories,
      productTypes,
      priceRange,
      customOnly,
      q,
      sort = 'featured',
      featured,
      bestseller,
      isNew,
      sublabel,
    } = req.query;

    const filter = {};

    if (categories) {
      const catList = String(categories)
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      if (catList.length > 0) {
        const orClauses = [];
        catList.forEach((raw) => {
          const normalized = CATEGORY_MAP[raw.toLowerCase()] || raw;
          if (normalized === 'tote-bags' || normalized === 'phone-cases') {
            orClauses.push({ sublabel: normalized });
            orClauses.push({ filterCat: normalized });
          } else {
            orClauses.push({ filterCat: new RegExp(`^${normalized}$`, 'i') });
            orClauses.push({ category: new RegExp(`^${normalized}$`, 'i') });
          }
        });
        if (orClauses.length > 0) {
          filter.$and = filter.$and || [];
          filter.$and.push({ $or: orClauses });
        }
      }
    }

    if (sublabel) {
      filter.sublabel = String(sublabel).trim().toLowerCase();
    }

    if (productTypes) {
      const typeList = String(productTypes)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (typeList.length > 0) {
        filter.productType = { $in: typeList };
      }
    }

    if (priceRange && priceRange !== 'all') {
      if (priceRange === 'under-800') {
        filter.price = { $lt: 800 };
      } else if (priceRange === '800-1499') {
        filter.price = { $gte: 800, $lte: 1499 };
      } else if (priceRange === '1500-2499') {
        filter.price = { $gte: 1500, $lte: 2499 };
      } else if (priceRange === '2500-plus') {
        filter.price = { $gte: 2500 };
      }
    }

    if (String(customOnly).toLowerCase() === 'true') {
      filter.customisable = true;
    }

    if (String(featured).toLowerCase() === 'true') {
      filter.featured = true;
    }

    if (String(bestseller).toLowerCase() === 'true') {
      filter.bestseller = true;
    }

    if (String(isNew).toLowerCase() === 'true') {
      filter.isNewArrival = true;
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { name: regex },
          { desc: regex },
          { category: regex },
          { filterCat: regex },
          { productType: regex },
          { style: regex },
          { sublabel: regex },
        ],
      });
    }

    let sortObj = { featured: -1, bestseller: -1, createdAt: -1 };
    if (sort === 'newest') sortObj = { isNewArrival: -1, createdAt: -1 };
    else if (sort === 'price-asc') sortObj = { price: 1 };
    else if (sort === 'price-desc') sortObj = { price: -1 };

    const products = await Product.find(filter).sort(sortObj);

    res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
};

export const getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug.toLowerCase() });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const addProductReview = async (req, res, next) => {
  try {
    const { author, rating, text } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (!author || !String(author).trim() || !text || !String(text).trim()) {
      return res.status(400).json({ success: false, message: 'Author name and review text are required.' });
    }

    const numericRating = Math.min(5, Math.max(1, Number(rating || 5)));

    product.reviews.unshift({
      author: String(author).trim().slice(0, 80),
      rating: numericRating,
      text: String(text).trim().slice(0, 800),
    });

    await product.save();

    notifyAdmin({
      type: 'REVIEW_NEW',
      title: `New ${numericRating}★ Review on ${product.name}`,
      message: `${String(author).trim()}: "${String(text).trim().slice(0, 140)}"`,
      link: 'products',
      meta: { productId: product._id, slug: product.slug, rating: numericRating },
      syncScope: 'products',
    }).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Review published.',
      reviews: product.reviews,
      product,
    });
  } catch (error) {
    next(error);
  }
};
