import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { FALLBACK_IMG_SVG, formatINR } from '../data/catalogMeta.js';

const HERO_OBJECTS = [
  {
    num: '01',
    tag: 'APPAREL',
    shortName: 'Studio Tee',
    fullName: 'Sunday Studio Oversized Tee',
    slug: 'abstract-geometry-oversized-tee',
    price: 1199,
    spec: '240 GSM · DTG PRINT',
    top: '52%',
    left: '29%',
    img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=400&q=80',
  },
  {
    num: '02',
    tag: 'WALL ART',
    shortName: 'Sunburst Poster',
    fullName: 'Warm Sunburst Wall Poster',
    slug: 'retro-graphic-art-poster',
    price: 1299,
    spec: '230 GSM · ARCHIVAL MATTE',
    top: '31%',
    left: '68%',
    img: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=400&q=80',
  },
  {
    num: '03',
    tag: 'DRINKWARE',
    shortName: 'Coffee Mug',
    fullName: 'Morning Coffee Ceramic Mug',
    slug: 'minimalist-typography-ceramic-mug',
    price: 599,
    spec: '330 ML · MATTE GLAZE',
    top: '72%',
    left: '64%',
    img: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=400&q=80',
  },
];

const HERO_SCENE_FALLBACK =
  'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1200&q=85';

export default function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [heroSrc, setHeroSrc] = useState('/images/hero-flatlay.jpg');
  const activeObject = HERO_OBJECTS[activeIndex];

  return (
    <section className="relative bg-canvas paper-grid border-b-2 border-ink overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left 6 Cols */}
          <div className="lg:col-span-6 space-y-6">
            {/* Top Status Strip */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] bg-pop text-ink px-3 py-1 border-2 border-ink shadow-brutal-sm -rotate-2">
                <Sparkles className="w-3 h-3" />
                Print Studio · Made to Order
              </span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink px-2.5 py-1 border-2 border-ink bg-lavender">
                Printed in India
              </span>
            </div>

            {/* Stacked Neo-Brutalist Display Headline */}
            <h1 className="font-display font-black uppercase text-4xl sm:text-5xl xl:text-[58px] leading-[1.03] tracking-tight text-ink">
              <span className="block">Your Ideas.</span>
              <span className="block mt-1">Our Canvas.</span>
              <span className="inline-block mt-2.5 bg-accent text-white px-3.5 py-1.5 border-2 border-ink shadow-brutal-md -rotate-1">
                Made to Print.
              </span>
            </h1>

            <p className="font-sans text-base sm:text-lg text-ink-secondary max-w-xl leading-relaxed">
              Independent posters, 240 GSM heavyweight tees, stoneware mugs, and custom objects
              printed one at a time on archival stocks — zero deadstock, sharp pigment color,
              dispatched in 2–3 days.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/shop"
                className="h-12 px-6 bg-ink text-canvas font-mono text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 brutal-btn"
              >
                Shop Collections
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/product/abstract-geometry-oversized-tee"
                className="h-12 px-6 bg-pop text-ink font-mono text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 brutal-btn hover:opacity-95"
              >
                Create Your Own
              </Link>
            </div>

            {/* Featured Prints Selector (Bidirectionally synced with hotspots) */}
            <div className="pt-4 border-t-2 border-ink/15">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-ink-secondary">
                  Featured Prints (Click To Inspect)
                </span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink bg-lavender px-2 py-0.5 border border-ink">
                  3 Objects
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {HERO_OBJECTS.map((obj, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={obj.num}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`text-left p-3 border-2 border-ink transition-all ${
                        isActive
                          ? 'bg-ink text-canvas shadow-[4px_4px_0_#157A74] -translate-y-0.5'
                          : 'bg-surface text-ink hover:bg-subtle shadow-[2px_2px_0_#0B1F3A]'
                      }`}
                    >
                      <div className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] flex items-center gap-1.5">
                        <span className={isActive ? 'text-pop' : 'text-accent'}>{obj.num}</span>
                        <span className={isActive ? 'text-line' : 'text-ink-muted'}>
                          · {obj.tag}
                        </span>
                      </div>
                      <div className="font-sans font-bold text-sm mt-1 truncate">
                        {obj.shortName}
                      </div>
                      <div className={`font-mono text-[11px] font-bold mt-0.5 tabular-nums ${isActive ? 'text-canvas' : 'text-ink-secondary'}`}>
                        {formatINR(obj.price)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 6 Cols: Interactive Studio Flat-Lay Card with Pulsing Hotspots */}
          <div className="lg:col-span-6">
            <div className="relative border-2 border-ink bg-subtle shadow-brutal-xl overflow-hidden aspect-[4/3.6]">
              <img
                src={heroSrc}
                alt="LE VOID Print Studio flat-lay featuring oversized tee, sunburst poster, and ceramic mug"
                onError={() => {
                  if (heroSrc !== HERO_SCENE_FALLBACK) setHeroSrc(HERO_SCENE_FALLBACK);
                }}
                className="w-full h-full object-cover"
              />

              {/* Subtle Studio Corner Tag */}
              <div className="absolute top-3 left-3 bg-canvas/95 border-2 border-ink px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.14em] z-10">
                Studio Edition · Vol. 04
              </div>

              {/* 3 Bidirectionally Synced Pulsing Hotspots */}
              {HERO_OBJECTS.map((obj, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={obj.num}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    style={{ top: obj.top, left: obj.left }}
                    aria-label={`Inspect ${obj.fullName}`}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full border-2 border-ink font-mono text-[11px] font-bold flex items-center justify-center transition-all hotspot-pulse ${
                      isActive
                        ? 'bg-pop text-ink scale-110 shadow-[0_0_0_3px_#FFFDF9]'
                        : 'bg-surface text-ink hover:bg-pop hover:text-ink'
                    }`}
                  >
                    {obj.num}
                  </button>
                );
              })}

              {/* Floating Bottom-Left Product Preview Card */}
              <Link
                to={`/product/${activeObject.slug}`}
                className="absolute bottom-3.5 left-3.5 right-3.5 sm:right-auto sm:w-[300px] z-20 bg-surface border-2 border-ink shadow-brutal-md p-2.5 flex items-center gap-3 hover:-translate-y-0.5 transition-transform group"
              >
                <img
                  src={activeObject.img}
                  alt={activeObject.fullName}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_IMG_SVG;
                  }}
                  className="w-16 h-16 object-cover border-2 border-ink bg-subtle shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em]">
                    <span className="text-accent">{activeObject.num}</span>
                    <span className="text-ink-muted">{activeObject.tag}</span>
                  </div>
                  <p className="font-sans font-bold text-sm text-ink truncate group-hover:text-accent transition-colors">
                    {activeObject.fullName}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-display font-extrabold text-xs text-ink tabular-nums">
                      {formatINR(activeObject.price)}
                    </span>
                    <span className="font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-accent flex items-center gap-0.5">
                      Inspect <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
