import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles } from 'lucide-react';

const EDITORIAL_FALLBACK =
  'https://images.unsplash.com/photo-1513364778744-94dd72b90c6f?auto=format&fit=crop&w=1200&q=85';

export default function EditorialBanner() {
  const [imgSrc, setImgSrc] = useState('/images/editorial-banner.jpg');

  return (
    <section className="bg-canvas py-16 px-4 sm:px-6 lg:px-8 border-b-2 border-ink">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 border-2 border-ink bg-surface shadow-[9px_9px_0_#0B1F3A] overflow-hidden">
          {/* Left 7 Cols: Studio Photograph */}
          <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-[460px] bg-subtle border-b-2 lg:border-b-0 lg:border-r-2 border-ink overflow-hidden">
            <img
              src={imgSrc}
              alt="Inside LE VOID Print Studio examining freshly printed posters and ink swatches"
              onError={() => {
                if (imgSrc !== EDITORIAL_FALLBACK) setImgSrc(EDITORIAL_FALLBACK);
              }}
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-4 left-4 bg-accent text-white font-mono text-[10px] font-bold uppercase tracking-[0.14em] px-3 py-1.5 border border-canvas/40">
              Kolkata Print Desk · Made to Order
            </span>
          </div>

          {/* Right 5 Cols: Copy + Spec Strip + CTAs */}
          <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div>
              <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-[0.16em] bg-pop text-ink border-2 border-ink px-2.5 py-1 mb-4 -rotate-1">
                Studio Manifesto
              </span>
              <h2 className="font-display font-black uppercase text-2xl sm:text-4xl leading-[1.08] tracking-tight">
                Good Design.
                <span className="block text-accent mt-1">Made Personal.</span>
              </h2>
              <p className="font-sans text-sm sm:text-base text-ink-secondary mt-4 leading-relaxed">
                Every order hits our press only after you click place order. From adding your
                monogram to uploading custom artwork, we pair archival papers and combed heavyweight
                cotton with vivid water-based pigment inks.
              </p>
            </div>

            {/* 3-Box Spec Strip */}
            <div className="grid grid-cols-3 border-2 border-ink bg-canvas">
              <div className="p-3 border-r-2 border-ink text-center">
                <p className="font-display font-black text-xs sm:text-sm text-ink">230 GSM</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted mt-0.5">
                  Art Paper
                </p>
              </div>
              <div className="p-3 border-r-2 border-ink text-center">
                <p className="font-display font-black text-xs sm:text-sm text-ink">DTG</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted mt-0.5">
                  Water Ink
                </p>
              </div>
              <div className="p-3 text-center">
                <p className="font-display font-black text-xs sm:text-sm text-accent">2–3D</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted mt-0.5">
                  Dispatch
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="h-11 px-5 bg-ink text-canvas font-mono text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 brutal-btn"
              >
                Explore the Collection
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/product/abstract-geometry-oversized-tee"
                className="h-11 px-5 bg-pop text-ink font-mono text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 brutal-btn"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Customise
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
