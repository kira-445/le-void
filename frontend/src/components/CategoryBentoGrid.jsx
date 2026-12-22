import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { CATEGORIES, FALLBACK_IMG_SVG } from '../data/catalogMeta.js';

export default function CategoryBentoGrid() {
  return (
    <section className="bg-canvas py-16 px-4 sm:px-6 lg:px-8 border-b-2 border-ink">
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-accent mb-2">
              02 · Categories
            </p>
            <h2 className="font-display font-black text-2xl sm:text-4xl uppercase tracking-tight">
              Seven Print Lines
            </h2>
          </div>
          <Link
            to="/shop"
            className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 border-b-2 border-ink pb-0.5 hover:text-accent hover:border-accent transition-colors self-start sm:self-auto"
          >
            View All 12 Prints
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Asymmetric 4-Column Bento Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              className={`brutal-card relative overflow-hidden bg-subtle group flex flex-col justify-end ${cat.spanClass}`}
            >
              <img
                src={cat.img}
                alt={cat.name}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMG_SVG;
                }}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent" />

              <span className="absolute top-3 left-3 font-mono text-[10px] font-bold bg-surface text-ink px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_#0B1F3A]">
                {cat.num}
              </span>

              <span className="absolute top-3 right-3 w-8 h-8 bg-pop text-ink border-2 border-ink flex items-center justify-center group-hover:bg-accent group-hover:text-white transition-colors">
                <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
              </span>

              <div className="relative z-10 p-5 text-canvas">
                <h3 className="font-display font-black uppercase text-lg sm:text-xl leading-tight">
                  {cat.name}
                </h3>
                <p className="font-sans text-xs sm:text-sm text-canvas/85 mt-1 max-w-sm">
                  {cat.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
