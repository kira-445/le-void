import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus, Sparkles } from 'lucide-react';
import { FALLBACK_IMG_SVG, formatINR } from '../data/catalogMeta.js';
import { useCart } from '../context/CartContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [selectedColor, setSelectedColor] = useState(
    product.colors?.[0]?.name || 'Default'
  );

  const wishlisted = isWishlisted(product.slug);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      product,
      color: selectedColor,
      size: product.sizes?.[0] || 'Standard',
      qty: 1,
    });
    showToast(`Added "${product.name}" to your bag.`, 'success');
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWishlist(product);
    showToast(
      added ? 'Saved to your wishlist.' : 'Removed from wishlist.',
      added ? 'success' : 'info'
    );
  };

  return (
    <article className="brutal-card bg-surface flex flex-col h-full group overflow-hidden">
      {/* Image Frame */}
      <Link
        to={`/product/${product.slug}`}
        className="relative aspect-[4/4.2] bg-subtle border-b-2 border-ink overflow-hidden block"
      >
        <img
          src={product.img}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMG_SVG;
          }}
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
        />

        {/* Top-left Status Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5 z-10">
          {product.isNew && (
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] bg-pop text-ink px-2 py-0.5 border border-ink -rotate-2 shadow-[2px_2px_0_#0B1F3A]">
              New
            </span>
          )}
          {product.bestseller && (
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] bg-ink text-canvas px-2 py-0.5 border border-ink shadow-[2px_2px_0_#157A74]">
              Bestseller
            </span>
          )}
          {product.discount && (
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] bg-surface text-ink px-2 py-0.5 border border-ink">
              {product.discount}
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 border-2 border-ink flex items-center justify-center transition-colors ${
            wishlisted ? 'bg-accent text-white' : 'bg-surface text-ink hover:bg-subtle'
          }`}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className="w-3.5 h-3.5" fill={wishlisted ? 'currentColor' : 'none'} strokeWidth={2.5} />
        </button>

        {/* Bottom Style & Customisable Pills */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-10">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] bg-canvas/95 text-ink px-2 py-0.5 border border-ink">
            {product.style || product.category}
          </span>
          {product.customisable && (
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.1em] bg-pop text-ink px-1.5 py-0.5 border border-ink flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" />
              Custom
            </span>
          )}
        </div>
      </Link>

      {/* Card Body */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            {product.productType}
          </span>
          <span className="font-mono text-[9px] text-ink-muted truncate">
            {product.spec}
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-sans font-bold text-base text-ink leading-snug hover:text-accent transition-colors line-clamp-2"
        >
          {product.name}
        </Link>

        {/* Color Swatches */}
        {product.colors?.length > 0 && (
          <div className="flex items-center gap-1.5 mt-3">
            {product.colors.map((c) => {
              const active = selectedColor === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedColor(c.name)}
                  title={c.name}
                  aria-label={`Select color ${c.name}`}
                  className={`w-4 h-4 rounded-full border-2 transition-transform ${
                    active
                      ? 'border-accent ring-2 ring-accent/30 scale-110'
                      : 'border-ink hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
            <span className="font-mono text-[9px] text-ink-muted ml-1 truncate">
              {selectedColor}
            </span>
          </div>
        )}

        {/* Price + Quick Add */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-line/70">
          <div className="flex items-baseline gap-2">
            <span className="font-display font-extrabold text-base text-ink tabular-nums">
              {formatINR(product.price)}
            </span>
            {product.mrp > product.price && (
              <span className="font-mono text-[11px] text-ink-muted line-through tabular-nums">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            className="h-8 px-2.5 bg-ink text-canvas font-mono text-[9px] font-bold uppercase tracking-[0.12em] flex items-center gap-1 brutal-btn hover:bg-accent"
          >
            <Plus className="w-3 h-3" strokeWidth={3} />
            Quick Add
          </button>
        </div>
      </div>
    </article>
  );
}
