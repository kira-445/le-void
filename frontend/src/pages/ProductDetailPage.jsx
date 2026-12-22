import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import api from '../api/client.js';
import {
  CUSTOM_ART_PRICE,
  CUSTOM_BUNDLE_PRICE,
  CUSTOM_TEXT_PRICE,
  FALLBACK_IMG_SVG,
  formatINR,
} from '../data/catalogMeta.js';
import { useCart } from '../context/CartContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import CustomisationStudio from '../components/CustomisationStudio.jsx';

const INITIAL_CUSTOM = {
  text: '',
  font: 'bold',
  finish: 'stamp',
  color: '#0B1F3A',
  textSize: 18,
  textX: 50,
  textY: 64,
  artUrl: '',
  artPublicId: '',
  artScale: 100,
  artX: 50,
  artY: 40,
};

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);
  const [customState, setCustomState] = useState(INITIAL_CUSTOM);
  const [activeTab, setActiveTab] = useState('specs');

  // Review form
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/products/${slug}`);
        if (active && res.product) {
          setProduct(res.product);
          setSelectedColor(res.product.colors?.[0]?.name || 'Default');
          setSelectedSize(res.product.sizes?.[0] || 'Standard');
          setCustomState(INITIAL_CUSTOM);
          setQty(1);
        }
      } catch (err) {
        if (active) setError(err.message || 'Product not found.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 h-[500px] bg-surface border-2 border-ink animate-pulse" />
          <div className="lg:col-span-6 h-[500px] bg-surface border-2 border-ink animate-pulse" />
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="max-w-md mx-auto bg-surface border-2 border-ink shadow-brutal-md p-8">
          <h1 className="font-display font-black uppercase text-2xl">Print Not Found</h1>
          <p className="font-sans text-sm text-ink-secondary mt-2">{error}</p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 h-11 px-5 bg-ink text-canvas font-mono text-xs font-bold uppercase tracking-wider brutal-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Shop
          </Link>
        </div>
      </main>
    );
  }

  const wishlisted = isWishlisted(product.slug);
  const hasText = product.customisable && Boolean(customState.text.trim());
  const hasArt = product.customisable && Boolean(customState.artUrl.trim());
  const addOnCost =
    hasText && hasArt
      ? CUSTOM_BUNDLE_PRICE
      : hasArt
      ? CUSTOM_ART_PRICE
      : hasText
      ? CUSTOM_TEXT_PRICE
      : 0;
  const unitPrice = Number(product.price) + addOnCost;

  const handleAddToBag = () => {
    addItem({
      product,
      color: selectedColor,
      size: selectedSize,
      qty,
      customText: hasText ? customState.text.trim() : '',
      customArtUrl: hasArt ? customState.artUrl.trim() : '',
      customMeta: hasText || hasArt ? customState : null,
    });
    showToast(`Added ${qty} × ${product.name} to your bag.`, 'success');
  };

  const handleWishlist = () => {
    const added = toggleWishlist(product);
    showToast(added ? 'Saved to wishlist.' : 'Removed from wishlist.', added ? 'success' : 'info');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewAuthor.trim() || !reviewText.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await api.post(`/products/${product._id}/reviews`, {
        author: reviewAuthor.trim(),
        rating: reviewRating,
        text: reviewText.trim(),
      });
      setProduct(res.product);
      setReviewAuthor('');
      setReviewRating(5);
      setReviewText('');
      showToast('Review published! Thank you.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="bg-canvas py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted mb-6">
          <Link to="/" className="hover:text-ink">Home</Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-ink">Shop</Link>
          <span>/</span>
          <span className="text-accent">{product.name}</span>
        </div>

        {/* Main 12-Col Product Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Gallery */}
          <div className="lg:col-span-6">
            <div className="relative bg-subtle border-2 border-ink shadow-brutal-xl overflow-hidden aspect-[4/4.2]">
              <img
                src={product.img}
                alt={product.name}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMG_SVG;
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 flex flex-col items-start gap-2">
                {product.isNew && (
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] bg-accent text-white px-2.5 py-1 border-2 border-ink -rotate-2">
                    New Arrival
                  </span>
                )}
                {product.bestseller && (
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] bg-ink text-canvas px-2.5 py-1 border-2 border-ink">
                    Bestseller
                  </span>
                )}
              </div>
              {product.customisable && (
                <div className="absolute bottom-4 left-4 bg-surface border-2 border-ink px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  Customisation Studio Available
                </div>
              )}
            </div>
          </div>

          {/* Details Panel */}
          <div className="lg:col-span-6 bg-surface border-2 border-ink shadow-brutal-md p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                  {product.category}
                </span>
                <span className="text-ink-muted">·</span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                  {product.productType}
                </span>
                <span className="text-ink-muted">·</span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-secondary">
                  {product.spec}
                </span>
              </div>

              <h1 className="font-display font-black uppercase text-2xl sm:text-4xl leading-tight tracking-tight">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-3 mt-4">
                <span className="font-display font-black text-3xl text-ink tabular-nums">
                  {formatINR(unitPrice)}
                </span>
                {product.mrp > product.price && (
                  <span className="font-mono text-sm text-ink-muted line-through tabular-nums">
                    {formatINR(product.mrp)}
                  </span>
                )}
                {product.discount && (
                  <span className="font-mono text-[10px] font-bold uppercase bg-accent text-white px-2 py-0.5 border border-ink">
                    {product.discount}
                  </span>
                )}
                {addOnCost > 0 && (
                  <span className="font-mono text-[10px] font-bold uppercase bg-subtle text-accent px-2 py-0.5 border border-ink">
                    Includes +{formatINR(addOnCost)} Custom
                  </span>
                )}
              </div>

              <p className="font-sans text-sm sm:text-base text-ink-secondary mt-4 leading-relaxed">
                {product.desc}
              </p>
            </div>

            {/* Base Color Swatches */}
            {product.colors?.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-secondary">
                    Base Color
                  </span>
                  <span className="font-mono text-[10px] font-bold text-ink">
                    {selectedColor}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.colors.map((c) => {
                    const active = selectedColor === c.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.name)}
                        className={`flex items-center gap-2 px-3 py-2 border-2 border-ink font-mono text-[10px] font-bold uppercase transition-all ${
                          active ? 'bg-ink text-canvas shadow-[2px_2px_0_#157A74]' : 'bg-canvas text-ink hover:bg-subtle'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-ink"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sizes / Editions */}
            {product.sizes?.length > 0 && (
              <div>
                <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-secondary mb-2">
                  Size / Edition
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`min-w-[54px] h-10 px-3.5 border-2 border-ink font-mono text-xs font-bold uppercase transition-all ${
                          active
                            ? 'bg-accent text-white shadow-[2px_2px_0_#0B1F3A]'
                            : 'bg-canvas text-ink hover:bg-subtle'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Add to Bag + Wishlist */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="flex items-center border-2 border-ink bg-canvas h-12">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-full flex items-center justify-center hover:bg-subtle"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center font-mono text-xs font-bold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(20, q + 1))}
                  className="w-10 h-full flex items-center justify-center hover:bg-subtle"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToBag}
                className="flex-1 min-w-[200px] h-12 px-6 bg-ink text-canvas font-mono text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 brutal-btn hover:bg-accent"
              >
                <ShoppingBag className="w-4 h-4" />
                Add to Bag — {formatINR(unitPrice * qty)}
              </button>

              <button
                type="button"
                onClick={handleWishlist}
                className={`w-12 h-12 border-2 border-ink flex items-center justify-center brutal-btn ${
                  wishlisted ? 'bg-accent text-white' : 'bg-canvas text-ink'
                }`}
                aria-label="Toggle wishlist"
              >
                <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* Dispatch Guarantee Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-line">
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase text-ink-secondary">
                <Truck className="w-4 h-4 text-accent shrink-0" />
                Free shipping above ₹1,499
              </div>
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase text-ink-secondary">
                <Check className="w-4 h-4 text-accent shrink-0" />
                Dispatches in 2–3 business days
              </div>
            </div>

            {/* Specs / Shipping / Reviews Tabs */}
            <div className="border-t-2 border-ink pt-5">
              <div className="flex border-2 border-ink bg-canvas mb-4">
                {[
                  { id: 'specs', label: 'Specs' },
                  { id: 'shipping', label: 'Shipping' },
                  { id: 'reviews', label: `Reviews (${product.reviews?.length || 0})` },
                ].map((tab, idx) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] transition-colors ${
                      idx > 0 ? 'border-l-2 border-ink' : ''
                    } ${
                      activeTab === tab.id ? 'bg-ink text-canvas' : 'text-ink hover:bg-subtle'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'specs' && (
                <div className="space-y-2.5 text-sm font-sans text-ink-secondary">
                  <p><strong className="text-ink">Print Process:</strong> {product.printSpec}</p>
                  <p><strong className="text-ink">Spec Sheet:</strong> {product.spec}</p>
                  <p><strong className="text-ink">Style Line:</strong> {product.style}</p>
                  <p><strong className="text-ink">Stock Status:</strong> {product.stock > 0 ? `${product.stock} ready-to-print blanks` : 'Made to order'}</p>
                </div>
              )}

              {activeTab === 'shipping' && (
                <ul className="space-y-2 text-sm font-sans text-ink-secondary list-disc pl-5">
                  <li>Every piece is printed on demand in our Kolkata studio within 2–3 working days.</li>
                  <li>Free pan-India shipping on orders of ₹1,499 or more (₹99 flat below threshold).</li>
                  <li>Posters ship in crush-proof kraft tubes; framed editions arrive bubble-crated.</li>
                  <li>Easy 7-day replacement for transit damage or print defects.</li>
                </ul>
              )}

              {activeTab === 'reviews' && (
                <div className="space-y-5">
                  {product.reviews?.length > 0 ? (
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                      {product.reviews.map((rev, i) => (
                        <div key={rev._id || i} className="bg-canvas border-2 border-ink p-3.5">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-mono text-[11px] font-bold uppercase">
                              {rev.author}
                            </span>
                            <div className="flex items-center gap-0.5 text-accent">
                              {Array.from({ length: rev.rating || 5 }).map((_, idx) => (
                                <Star key={idx} className="w-3 h-3 fill-current" />
                              ))}
                            </div>
                          </div>
                          <p className="font-sans text-sm text-ink-secondary">{rev.text}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="font-sans text-sm text-ink-muted">
                      No reviews yet. Be the first to share your thoughts!
                    </p>
                  )}

                  {/* Submit Review Form */}
                  <form
                    onSubmit={handleSubmitReview}
                    className="bg-subtle border-2 border-ink p-4 space-y-3"
                  >
                    <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                      Write a Review
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        required
                        value={reviewAuthor}
                        onChange={(e) => setReviewAuthor(e.target.value)}
                        placeholder="Your Name"
                        className="sm:col-span-2 h-9 px-3 bg-surface border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                      />
                      <select
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="h-9 px-2 bg-surface border-2 border-ink font-mono text-xs"
                      >
                        <option value={5}>5 ★</option>
                        <option value={4}>4 ★</option>
                        <option value={3}>3 ★</option>
                        <option value={2}>2 ★</option>
                        <option value={1}>1 ★</option>
                      </select>
                    </div>
                    <textarea
                      required
                      rows={2}
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="How was the print quality and fit?"
                      className="w-full p-3 bg-surface border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="h-9 px-4 bg-ink text-canvas font-mono text-[10px] font-bold uppercase tracking-wider brutal-btn disabled:opacity-60"
                    >
                      {submittingReview ? 'Publishing...' : 'Submit Review'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Upgraded Customisation Studio (only for customisable products) */}
        {product.customisable && (
          <CustomisationStudio
            product={product}
            value={customState}
            onChange={setCustomState}
          />
        )}
      </div>
    </main>
  );
}
