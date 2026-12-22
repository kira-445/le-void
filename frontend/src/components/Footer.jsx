import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Mail, Send, CheckCircle2 } from 'lucide-react';
import api from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';

const WORDMARK_LETTERS = ['L', 'E', ' ', 'V', 'O', 'I', 'D'];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribedMsg, setSubscribedMsg] = useState('');
  const { showToast } = useToast();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/newsletter', { email: email.trim() });
      setSubscribedMsg(res.message || 'Use code FIRST10 for 10% off!');
      setEmail('');
      showToast('Subscribed! Code FIRST10 unlocked.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not subscribe right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative mt-16 no-print">
      {/* Overlapping Newsletter Band */}
      <section className="bg-rail border-t-2 border-ink pt-14 pb-0 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1160px] mx-auto relative z-10 -mb-10">
          <div className="bg-surface border-2 border-ink shadow-[8px_8px_0_#157A74] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <span className="inline-block bg-pop text-ink font-mono text-[10px] font-bold uppercase tracking-[0.16em] px-2.5 py-1 border-2 border-ink -rotate-1 mb-3">
                10% Off First Order
              </span>
              <h2 className="font-display font-black text-2xl sm:text-3xl uppercase leading-tight tracking-tight">
                Join the Creative List
              </h2>
              <p className="font-sans text-sm sm:text-base text-ink-secondary mt-2 max-w-xl">
                Early access to limited archival editions, custom studio drops, and instant{' '}
                <strong className="font-mono text-ink text-xs bg-lavender px-1.5 py-0.5 border border-ink">
                  FIRST10
                </strong>{' '}
                savings sent straight to your inbox.
              </p>
            </div>

            <div className="lg:col-span-5">
              {subscribedMsg ? (
                <div className="bg-subtle border-2 border-ink p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase text-ink">
                      You&apos;re In!
                    </p>
                    <p className="font-sans text-sm text-ink-secondary mt-0.5">
                      {subscribedMsg}
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full h-12 pl-10 pr-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                      aria-label="Email address for newsletter"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-12 px-5 bg-ink text-canvas font-mono text-[11px] font-bold uppercase tracking-[0.12em] flex items-center justify-center gap-2 brutal-btn shrink-0 disabled:opacity-60"
                  >
                    {submitting ? 'Joining...' : 'Subscribe'}
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Dark Neo-Brutalist Footer */}
      <footer className="bg-ink text-canvas pt-20 pb-8 px-4 sm:px-6 lg:px-8 border-t-2 border-ink overflow-hidden">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex h-2 mb-10">
            <span className="flex-1 bg-pop" />
            <span className="flex-1 bg-accent" />
            <span className="flex-1 bg-lavender" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-canvas/15">
            {/* Brand Summary */}
            <div className="md:col-span-4 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-pop text-ink border-2 border-canvas flex items-center justify-center">
                  <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none" aria-hidden="true">
                    <path d="M5 7H10.5V20.5H16.5V25H5V7Z" fill="currentColor" />
                    <path d="M15.5 7H20.8L23 16.5L25.2 7H29L24.9 25H20.9L15.5 7Z" fill="currentColor" />
                  </svg>
                </div>
                <div>
                  <p className="font-display font-black text-base tracking-wider uppercase leading-none">
                    LE VOID
                  </p>
                  <p className="font-mono text-[9px] tracking-[0.2em] text-line uppercase mt-1">
                    Print Studio · Made to Order
                  </p>
                </div>
              </div>
              <p className="font-sans text-sm text-line leading-relaxed max-w-sm">
                Independent print-on-demand studio crafting archival wall prints, heavyweight
                graphic apparel, and custom-personalised everyday objects in India.
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pop">
                Zero Deadstock · Printed On Demand
              </p>
            </div>

            {/* 01 Collections */}
            <div className="md:col-span-3">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-pop mb-4">
                01 / Collections
              </h3>
              <ul className="space-y-2.5 font-sans text-sm text-canvas/85">
                <li><Link to="/category/graphic-apparel" className="hover:text-accent transition-colors">Graphic Apparel</Link></li>
                <li><Link to="/category/custom-drinkware" className="hover:text-accent transition-colors">Custom Drinkware</Link></li>
                <li><Link to="/category/art-prints" className="hover:text-accent transition-colors">Art Prints &amp; Posters</Link></li>
                <li><Link to="/category/tote-bags" className="hover:text-accent transition-colors">Tote Bags</Link></li>
                <li><Link to="/category/phone-cases" className="hover:text-accent transition-colors">Phone Cases</Link></li>
                <li><Link to="/category/home-living" className="hover:text-accent transition-colors">Home &amp; Living</Link></li>
                <li><Link to="/category/personalised-gifts" className="hover:text-accent transition-colors">Personalised Gifts</Link></li>
              </ul>
            </div>

            {/* 02 Customer Care */}
            <div className="md:col-span-2">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-pop mb-4">
                02 / Customer Care
              </h3>
              <ul className="space-y-2.5 font-sans text-sm text-canvas/85">
                <li><Link to="/shop" className="hover:text-pop transition-colors">Shop All</Link></li>
                <li><Link to="/cart" className="hover:text-pop transition-colors">Shopping Bag</Link></li>
                <li><Link to="/account" className="hover:text-pop transition-colors">Track Orders</Link></li>
                <li><Link to="/shipping-policy" className="hover:text-pop transition-colors">Shipping Policy</Link></li>
                <li><Link to="/refund-policy" className="hover:text-pop transition-colors">Refund &amp; Returns</Link></li>
                <li><Link to="/privacy-policy" className="hover:text-pop transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-pop transition-colors">Terms &amp; Conditions</Link></li>
              </ul>
            </div>

            {/* 03 The Print Studio */}
            <div className="md:col-span-3">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-pop mb-4">
                03 / The Print Studio
              </h3>
              <div className="space-y-2.5 font-sans text-sm text-canvas/85">
                <p>14B Hindustan Park, Gariahat</p>
                <p>Kolkata, West Bengal 700029</p>
                <a
                  href="mailto:studio@levoidprint.in"
                  className="block font-mono text-xs text-canvas hover:text-accent transition-colors pt-1"
                >
                  studio@levoidprint.in
                </a>
                <Link
                  to="/contact"
                  className="inline-block mt-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] px-3 py-1.5 border border-canvas/40 hover:border-accent hover:text-accent transition-colors"
                >
                  Contact Us →
                </Link>
              </div>
            </div>
          </div>

          {/* Giant Interactive Wordmark */}
          <div className="relative py-8 sm:py-10 select-none overflow-hidden flex items-center justify-center">
            <div
              className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] z-10"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,210,63,0) 0%, #FFD23F 25%, #157A74 50%, #8B7EC8 75%, rgba(139,126,200,0) 100%)',
              }}
            />
            <div
              className="font-display font-black uppercase tracking-[0.04em] leading-none text-canvas/95 flex items-center justify-center whitespace-nowrap"
              style={{ fontSize: 'clamp(48px, 14vw, 190px)' }}
              aria-label="LE VOID"
            >
              {WORDMARK_LETTERS.map((char, idx) =>
                char === ' ' ? (
                  <span key={idx} className="inline-block w-[0.35em]" />
                ) : (
                  <span key={idx} className="footer-wordmark-letter cursor-default">
                    {char}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-canvas/15">
            <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-line">
                © {new Date().getFullYear()} LE VOID Print Studio. All rights reserved.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-[0.1em] text-canvas/75">
                <Link to="/privacy-policy" className="hover:text-pop transition-colors">Privacy</Link>
                <span className="text-canvas/30">·</span>
                <Link to="/terms" className="hover:text-pop transition-colors">Terms</Link>
                <span className="text-canvas/30">·</span>
                <Link to="/shipping-policy" className="hover:text-pop transition-colors">Shipping</Link>
                <span className="text-canvas/30">·</span>
                <Link to="/refund-policy" className="hover:text-pop transition-colors">Refunds</Link>
              </div>
            </div>
            <button
              type="button"
              onClick={scrollToTop}
              className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] flex items-center gap-2 px-3.5 py-2 border border-pop/70 hover:border-pop hover:bg-pop hover:text-ink transition-colors"
            >
              Back to Top
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
