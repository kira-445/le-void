import React, { createContext, useContext, useEffect, useState } from 'react';

const WishlistContext = createContext(null);
const WISHLIST_KEY = 'levoid_wishlist_v1';

export const WishlistProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const isWishlisted = (slugOrId) =>
    items.some((p) => p.slug === slugOrId || p._id === slugOrId);

  const toggleWishlist = (product) => {
    const key = product.slug || product._id;
    let added = false;
    setItems((prev) => {
      const exists = prev.some((p) => p.slug === key || p._id === key);
      if (exists) {
        added = false;
        return prev.filter((p) => p.slug !== key && p._id !== key);
      }
      added = true;
      return [
        {
          _id: product._id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          price: product.price,
          mrp: product.mrp,
          img: product.img,
          spec: product.spec,
          customisable: product.customisable,
        },
        ...prev,
      ];
    });
    return added;
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist: items,
        isWishlisted,
        toggleWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
};
