import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard.jsx';

export default function MerchRail({ newArrivals = [], bestsellers = [] }) {
  const [activeTab, setActiveTab] = useState('new');
  const [progress, setProgress] = useState(0);
  const railRef = useRef(null);

  const items = activeTab === 'new' ? newArrivals.slice(0, 6) : bestsellers.slice(0, 6);

  const handleScroll = () => {
    const el = railRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setProgress(100);
      return;
    }
    setProgress(Math.min(100, Math.max(0, (el.scrollLeft / maxScroll) * 100)));
  };

  useEffect(() => {
    if (railRef.current) {
      railRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
    handleScroll();
  }, [activeTab, items.length]);

  const scrollBy = (direction) => {
    if (!railRef.current) return;
    const delta = direction === 'left' ? -340 : 340;
    railRef.current.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section className="bg-rail py-16 px-4 sm:px-6 lg:px-8 border-b-2 border-ink">
      <div className="max-w-[1440px] mx-auto">
        {/* Header & Tab Toggle */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-accent mb-2">
              04 · Curated Rail
            </p>
            <h2 className="font-display font-black text-2xl sm:text-4xl uppercase tracking-tight">
              Fresh Off The Press
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex border-2 border-ink bg-surface shadow-brutal-sm">
              <button
                type="button"
                onClick={() => setActiveTab('new')}
                className={`px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition-colors ${
                  activeTab === 'new' ? 'bg-ink text-canvas' : 'text-ink hover:bg-subtle'
                }`}
              >
                New Arrivals ({newArrivals.slice(0, 6).length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('best')}
                className={`px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] border-l-2 border-ink transition-colors ${
                  activeTab === 'best' ? 'bg-ink text-canvas' : 'text-ink hover:bg-subtle'
                }`}
              >
                Bestsellers ({bestsellers.slice(0, 6).length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollBy('left')}
                aria-label="Scroll left"
                className="w-10 h-10 bg-surface border-2 border-ink flex items-center justify-center brutal-btn"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={() => scrollBy('right')}
                aria-label="Scroll right"
                className="w-10 h-10 bg-surface border-2 border-ink flex items-center justify-center brutal-btn"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>

        {/* Snap-Scroll Horizontal Rail */}
        <div
          ref={railRef}
          onScroll={handleScroll}
          className="flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-4 pr-2"
        >
          {items.map((product) => (
            <div
              key={product.slug}
              className="snap-start shrink-0 w-[280px] sm:w-[310px]"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        {/* Live Scroll Progress Bar */}
        <div className="mt-4 h-2 w-full bg-surface border-2 border-ink overflow-hidden">
          <div
            className="h-full bg-accent transition-all duration-150"
            style={{ width: `${Math.max(16, progress)}%` }}
          />
        </div>
      </div>
    </section>
  );
}
