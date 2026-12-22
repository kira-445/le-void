import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  CUSTOM_ART_PRICE,
  CUSTOM_BUNDLE_PRICE,
  CUSTOM_TEXT_PRICE,
  FLAT_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
} from '../data/catalogMeta.js';

const CartContext = createContext(null);
const CART_KEY = 'levoid_cart_v1';
const PROMO_KEY = 'levoid_promo_v1';

const computeAddOn = (customText, customArtUrl) => {
  const hasText = Boolean(customText && String(customText).trim());
  const hasArt = Boolean(customArtUrl && String(customArtUrl).trim());
  if (hasText && hasArt) return CUSTOM_BUNDLE_PRICE;
  if (hasArt) return CUSTOM_ART_PRICE;
  if (hasText) return CUSTOM_TEXT_PRICE;
  return 0;
};

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [promoCode, setPromoCode] = useState(() => {
    try {
      return localStorage.getItem(PROMO_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  useEffect(() => {
    try {
      if (promoCode) localStorage.setItem(PROMO_KEY, promoCode);
      else localStorage.removeItem(PROMO_KEY);
    } catch {
      // ignore storage errors
    }
  }, [promoCode]);

  const addItem = ({
    product,
    color,
    size,
    qty = 1,
    customText = '',
    customArtUrl = '',
    customMeta = null,
  }) => {
    const cleanText = String(customText || '').trim();
    const cleanArt = String(customArtUrl || '').trim();
    const customAddOn = computeAddOn(cleanText, cleanArt);
    const basePrice = Number(product.price);
    const unitPrice = basePrice + customAddOn;
    const chosenColor = color || product.colors?.[0]?.name || 'Default';
    const chosenSize = size || product.sizes?.[0] || 'Standard';

    const lineKey = [
      product._id || product.slug,
      chosenColor,
      chosenSize,
      cleanText,
      cleanArt,
    ].join('::');

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.lineKey === lineKey);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], qty: updated[idx].qty + qty };
        return updated;
      }
      return [
        ...prev,
        {
          lineKey,
          productId: product._id || '',
          slug: product.slug,
          name: product.name,
          category: product.category,
          img: product.img,
          color: chosenColor,
          size: chosenSize,
          qty,
          basePrice,
          customAddOn,
          price: unitPrice,
          customText: cleanText,
          customArtUrl: cleanArt,
          customMeta,
        },
      ];
    });
  };

  const updateQty = (lineKey, nextQty) => {
    if (nextQty <= 0) {
      setItems((prev) => prev.filter((i) => i.lineKey !== lineKey));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.lineKey === lineKey ? { ...i, qty: Math.min(50, nextQty) } : i))
    );
  };

  const removeItem = (lineKey) => {
    setItems((prev) => prev.filter((i) => i.lineKey !== lineKey));
  };

  const clearCart = () => {
    setItems([]);
    setPromoCode('');
  };

  const applyPromoCode = (rawCode) => {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      setPromoCode('');
      return { ok: false, message: 'Enter a promo code.' };
    }
    if (code === 'FIRST10') {
      setPromoCode('FIRST10');
      return { ok: true, message: 'FIRST10 applied — 10% off your subtotal!' };
    }
    return { ok: false, message: 'Invalid promo code. Try FIRST10.' };
  };

  const removePromoCode = () => setPromoCode('');

  const totals = useMemo(() => {
    const itemCount = items.reduce((sum, i) => sum + Number(i.qty || 1), 0);
    const subtotal = items.reduce((sum, i) => sum + Number(i.price) * Number(i.qty || 1), 0);
    const discount = promoCode === 'FIRST10' ? Math.round(subtotal * 0.1) : 0;
    const shippingFee = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
    const total = Math.max(0, subtotal - discount + shippingFee);
    const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
    const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

    return {
      itemCount,
      subtotal,
      discount,
      shippingFee,
      total,
      remainingForFreeShipping,
      freeShippingProgress,
    };
  }, [items, promoCode]);

  return (
    <CartContext.Provider
      value={{
        items,
        promoCode,
        ...totals,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        applyPromoCode,
        removePromoCode,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
