import crypto from 'crypto';
import Product from '../models/Product.js';

export const FREE_SHIPPING_THRESHOLD = 1499;
export const FLAT_SHIPPING_FEE = 99;
export const CUSTOM_TEXT_PRICE = 149;
export const CUSTOM_ART_PRICE = 249;
export const CUSTOM_BUNDLE_PRICE = 349;
export const PROMO_CODES = {
  FIRST10: 0.1,
};

export const generateOrderId = () => {
  const num = crypto.randomInt(1000, 9999);
  return `LV-2026-${num}`;
};

export const generateTicketId = () => {
  const num = crypto.randomInt(1000, 9999);
  return `LV-MSG-${num}`;
};

/**
 * Recalculates authoritative cart pricing strictly from MongoDB product records.
 */
export const calculateOrderTotals = async (rawItems = [], promoCodeInput = '') => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    const err = new Error('Cart is empty. Add at least one print before checking out.');
    err.statusCode = 400;
    throw err;
  }

  const normalizedItems = [];
  let subtotal = 0;

  for (const raw of rawItems) {
    const qty = Math.max(1, Math.min(50, Math.floor(Number(raw.qty || 1))));
    let product = null;

    if (raw.productId && String(raw.productId).match(/^[a-fA-F0-9]{24}$/)) {
      product = await Product.findById(raw.productId);
    }
    if (!product && raw.slug) {
      product = await Product.findOne({ slug: String(raw.slug).toLowerCase() });
    }

    if (!product) {
      const err = new Error(`Product not found: ${raw.name || raw.slug || raw.productId}`);
      err.statusCode = 400;
      throw err;
    }

    const customText = product.customisable ? String(raw.customText || '').trim().slice(0, 28) : '';
    const customArtUrl = product.customisable ? String(raw.customArtUrl || '').trim() : '';

    let customAddOn = 0;
    if (customText && customArtUrl) {
      customAddOn = CUSTOM_BUNDLE_PRICE;
    } else if (customArtUrl) {
      customAddOn = CUSTOM_ART_PRICE;
    } else if (customText) {
      customAddOn = CUSTOM_TEXT_PRICE;
    }

    const basePrice = Number(product.price);
    const unitPrice = basePrice + customAddOn;
    subtotal += unitPrice * qty;

    normalizedItems.push({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      img: product.img,
      color: String(raw.color || product.colors?.[0]?.name || 'Default'),
      size: String(raw.size || product.sizes?.[0] || 'Standard'),
      qty,
      basePrice,
      customAddOn,
      price: unitPrice,
      customText,
      customArtUrl,
      customMeta: customText || customArtUrl ? raw.customMeta || null : null,
    });
  }

  const normalizedPromo = String(promoCodeInput || '').trim().toUpperCase();
  const discountRate = PROMO_CODES[normalizedPromo] || 0;
  const discount = discountRate > 0 ? Math.round(subtotal * discountRate) : 0;
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const total = Math.max(0, subtotal - discount + shippingFee);

  return {
    items: normalizedItems,
    subtotal,
    discount,
    shippingFee,
    total,
    promoCode: discountRate > 0 ? normalizedPromo : '',
  };
};

export const decrementProductStock = async (items = []) => {
  for (const item of items) {
    await Product.updateOne(
      { _id: item.productId, stock: { $gte: item.qty } },
      { $inc: { stock: -item.qty } }
    );
  }
};
