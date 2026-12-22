import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import api from '../api/client.js';
import ProductCard from '../components/ProductCard.jsx';
import {
  CATEGORIES,
  SHOP_FILTER_CATEGORIES,
  SHOP_PRICE_RANGES,
  SHOP_PRODUCT_TYPES,
} from '../data/catalogMeta.js';

export default function ShopPage() {
  const { slug: routeSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialCategory = useMemo(() => {
    if (!routeSlug) return [];
    const found = CATEGORIES.find((c) => c.slug === routeSlug);
    if (!found) return [routeSlug];
    return [found.filterValue];
  }, [routeSlug]);

  const [selectedCategories, setSelectedCategories] = useState(initialCategory);
  const [selectedPriceRange, setSelectedPriceRange] = useState('all');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [customOnly, setCustomOnly] = useState(false);
  const [sort, setSort] = useState('featured');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(12);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync when navigating between /category/:slug routes
  useEffect(() => {
    setSelectedCategories(initialCategory);
  }, [initialCategory]);

  // Sync when searching via header search bar
  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const fetchCatalog = async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (selectedCategories.length > 0) {
          params.set('categories', selectedCategories.join(','));
        }
        if (selectedTypes.length > 0) {
          params.set('productTypes', selectedTypes.join(','));
        }
        if (selectedPriceRange && selectedPriceRange !== 'all') {
          params.set('priceRange', selectedPriceRange);
        }
        if (customOnly) {
          params.set('customOnly', 'true');
        }
        if (searchQuery.trim()) {
          params.set('q', searchQuery.trim());
        }
        if (sort) {
          params.set('sort', sort);
        }

        const res = await api.get(`/products?${params.toString()}`);
        if (active) {
          setProducts(res.products || []);
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to fetch products.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchCatalog();
    return () => {
      active = false;
    };
  }, [selectedCategories, selectedTypes, selectedPriceRange, customOnly, searchQuery, sort]);

  useEffect(() => {
    api
      .get('/products')
      .then((res) => {
        if (typeof res?.count === 'number') setTotalCount(res.count);
      })
      .catch(() => {});
  }, []);

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleType = (type) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const clearAll = () => {
    setSelectedCategories([]);
    setSelectedPriceRange('all');
    setSelectedTypes([]);
    setCustomOnly(false);
    setSearchQuery('');
    if (searchParams.has('q')) {
      setSearchParams({});
    }
  };

  const activeCategoryMeta = routeSlug ? CATEGORIES.find((c) => c.slug === routeSlug) : null;

  const activeChips = [
    ...selectedCategories.map((c) => ({
      key: `cat-${c}`,
      label: c,
      onRemove: () => toggleCategory(c),
    })),
    ...(selectedPriceRange !== 'all'
      ? [
          {
            key: `price-${selectedPriceRange}`,
            label:
              SHOP_PRICE_RANGES.find((r) => r.value === selectedPriceRange)?.label ||
              selectedPriceRange,
            onRemove: () => setSelectedPriceRange('all'),
          },
        ]
      : []),
    ...selectedTypes.map((t) => ({
      key: `type-${t}`,
      label: t,
      onRemove: () => toggleType(t),
    })),
    ...(customOnly
      ? [
          {
            key: 'custom-only',
            label: 'Customisable Only',
            onRemove: () => setCustomOnly(false),
          },
        ]
      : []),
    ...(searchQuery.trim()
      ? [
          {
            key: `search-${searchQuery}`,
            label: `Search: "${searchQuery.trim()}"`,
            onRemove: () => {
              setSearchQuery('');
              setSearchParams({});
            },
          },
        ]
      : []),
  ];

  const FilterContent = (
    <div className="space-y-6">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b-2 border-ink pb-3">
        <span className="font-mono text-xs font-bold uppercase tracking-[0.14em]">
          Filter Products
        </span>
        <button
          type="button"
          onClick={clearAll}
          className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-accent hover:underline"
        >
          Clear All
        </button>
      </div>

      {/* Category Checkboxes */}
      <div>
        <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-secondary mb-3">
          Category
        </h3>
        <div className="space-y-2.5">
          {SHOP_FILTER_CATEGORIES.map((cat) => (
            <label key={cat} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                className="filter-checkbox"
                checked={selectedCategories.includes(cat)}
                onChange={() => toggleCategory(cat)}
              />
              <span className="font-sans text-sm font-medium group-hover:text-accent transition-colors">
                {cat}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Price Range Radios */}
      <div className="border-t border-line pt-5">
        <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-secondary mb-3">
          Price Range
        </h3>
        <div className="space-y-2.5">
          {SHOP_PRICE_RANGES.map((range) => (
            <label key={range.value} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="radio"
                name="priceRange"
                className="filter-radio"
                checked={selectedPriceRange === range.value}
                onChange={() => setSelectedPriceRange(range.value)}
              />
              <span className="font-sans text-sm font-medium group-hover:text-accent transition-colors">
                {range.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Product Type Checkboxes */}
      <div className="border-t border-line pt-5">
        <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-secondary mb-3">
          Product Type
        </h3>
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {SHOP_PRODUCT_TYPES.map((type) => (
            <label key={type} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                className="filter-checkbox"
                checked={selectedTypes.includes(type)}
                onChange={() => toggleType(type)}
              />
              <span className="font-sans text-sm font-medium group-hover:text-accent transition-colors">
                {type}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Customisable Only Toggle */}
      <div className="border-t border-line pt-5">
        <label className="flex items-center gap-2.5 cursor-pointer bg-subtle border-2 border-ink p-3">
          <input
            type="checkbox"
            className="filter-checkbox"
            checked={customOnly}
            onChange={(e) => setCustomOnly(e.target.checked)}
          />
          <div>
            <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink">
              Customisable Only
            </span>
            <span className="block font-sans text-xs text-ink-secondary">
              Add monogram or artwork
            </span>
          </div>
        </label>
      </div>
    </div>
  );

  return (
    <main className="bg-canvas min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Page Heading */}
        <div className="border-b-2 border-ink pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent mb-2">
              {activeCategoryMeta ? `Collection ${activeCategoryMeta.num}` : 'LE VOID Catalog'}
            </p>
            <h1 className="font-display font-black uppercase text-3xl sm:text-5xl tracking-tight">
              {activeCategoryMeta ? activeCategoryMeta.name : 'Shop All Prints'}
            </h1>
            <p className="font-sans text-sm sm:text-base text-ink-secondary mt-2 max-w-2xl">
              {activeCategoryMeta
                ? activeCategoryMeta.desc
                : 'Archival wall art, heavyweight cotton apparel, drinkware, and personalised gifts — all printed to order.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="lg:hidden h-10 px-4 bg-surface border-2 border-ink font-mono text-[11px] font-bold uppercase tracking-[0.1em] inline-flex items-center gap-2 brutal-btn self-start"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {mobileFiltersOpen ? 'Hide Filters' : 'Filter Products'}
          </button>
        </div>

        {/* Two-Column Shop Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Sticky Filter Sidebar */}
          <aside
            className={`lg:col-span-3 lg:sticky lg:top-24 bg-surface border-2 border-ink shadow-[4px_4px_0_#0B1F3A] p-5 ${
              mobileFiltersOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            {FilterContent}
          </aside>

          {/* Right Product Area */}
          <section className="lg:col-span-9 space-y-5">
            {/* Toolbar */}
            <div className="bg-surface border-2 border-ink p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.1em]">
                  Showing <span className="text-accent">{products.length}</span> of {totalCount}{' '}
                  prints
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="sort-select"
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted shrink-0"
                >
                  Sort
                </label>
                <select
                  id="sort-select"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="h-9 px-3 bg-canvas border-2 border-ink font-mono text-[11px] font-bold focus:outline-none focus:border-accent"
                >
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {/* Active Filter Chips */}
            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-ink text-canvas font-mono text-[10px] font-bold uppercase tracking-wider border border-ink hover:bg-accent transition-colors"
                  >
                    {chip.label}
                    <X className="w-3 h-3" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearAll}
                  className="font-mono text-[10px] font-bold uppercase text-accent hover:underline ml-1"
                >
                  Reset All
                </button>
              </div>
            )}

            {/* Product Grid */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="bg-surface border-2 border-ink h-[420px] animate-pulse"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="bg-surface border-2 border-ink p-8 text-center">
                <p className="font-mono text-xs font-bold uppercase text-accent">{error}</p>
              </div>
            ) : products.length === 0 ? (
              <div className="bg-surface border-2 border-ink shadow-brutal-sm p-12 text-center">
                <Search className="w-8 h-8 mx-auto text-ink-muted mb-3" />
                <h2 className="font-display font-black uppercase text-xl">
                  No Prints Match Your Filters
                </h2>
                <p className="font-sans text-sm text-ink-secondary mt-2">
                  Try widening your price range or clearing a category filter.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-5 h-10 px-5 bg-ink text-canvas font-mono text-[11px] font-bold uppercase tracking-wider brutal-btn"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {products.map((product) => (
                  <ProductCard key={product.slug} product={product} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
