import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import api from '../api/client.js';
import HeroSection from '../components/HeroSection.jsx';
import CategoryBentoGrid from '../components/CategoryBentoGrid.jsx';
import ProductCard from '../components/ProductCard.jsx';
import EditorialBanner from '../components/EditorialBanner.jsx';
import MerchRail from '../components/MerchRail.jsx';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.get('/products');
        if (active) setProducts(res.products || []);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load catalog.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const featured = products.filter((p) => p.featured).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNew).slice(0, 6);
  const bestsellers = products.filter((p) => p.bestseller).slice(0, 6);

  return (
    <main>
      {/* 01 Hero Section */}
      <HeroSection />

      {/* 02 Categories Asymmetric Bento Grid */}
      <CategoryBentoGrid />

      {/* 03 Featured — The Design Edit */}
      <section className="bg-rail py-16 px-4 sm:px-6 lg:px-8 border-b-2 border-ink">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-accent mb-2">
                03 · Featured
              </p>
              <h2 className="font-display font-black text-2xl sm:text-4xl uppercase tracking-tight">
                The Design Edit
              </h2>
            </div>
            <Link
              to="/shop"
              className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 border-b-2 border-ink pb-0.5 hover:text-accent hover:border-accent transition-colors self-start sm:self-auto"
            >
              Browse Full Catalog
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-surface border-2 border-ink h-[420px] animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="bg-surface border-2 border-ink p-6 shadow-brutal-sm">
              <p className="font-mono text-xs font-bold text-accent uppercase">
                Catalog Notice
              </p>
              <p className="font-sans text-sm text-ink-secondary mt-1">
                {error} Make sure the backend API is running and connected to MongoDB.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(featured.length > 0 ? featured : products.slice(0, 4)).map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Editorial Banner — Good Design. Made Personal. */}
      <EditorialBanner />

      {/* 04 Tabbed Merch Rail (New Arrivals / Bestsellers) */}
      <MerchRail
        newArrivals={newArrivals.length > 0 ? newArrivals : products.slice(0, 6)}
        bestsellers={bestsellers.length > 0 ? bestsellers : products.slice(0, 6)}
      />
    </main>
  );
}
