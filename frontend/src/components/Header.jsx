import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalogMeta.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationBell from './NotificationBell.jsx';

const MARQUEE_TEXT =
  'MADE TO ORDER · PRINTED FOR YOU ● ORIGINAL DESIGNS · CUSTOM CREATIONS ● FREE SHIPPING ABOVE ₹1,499 ● USE CODE FIRST10 FOR 10% OFF';

export default function Header() {
  const { itemCount } = useCart();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [catOpen, setCatOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    setCatOpen(false);
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setCatOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchValue.trim();
    if (q) {
      navigate(`/shop?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/shop');
    }
    setDrawerOpen(false);
  };

  const firstName = user?.name ? user.name.split(' ')[0] : '';

  const navLinkClass = (active) =>
    `font-mono text-[11px] font-bold uppercase tracking-[0.12em] px-2.5 py-1.5 transition-colors ${
      active ? 'text-accent' : 'text-ink hover:text-accent'
    }`;

  return (
    <header className="sticky top-0 z-50 w-full no-print">
      {/* Infinite Announcement Marquee */}
      <div className="marquee-container bg-ink text-canvas border-b-2 border-ink overflow-hidden py-1.5 select-none">
        <div className="marquee-track">
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className="font-mono text-[10px] font-bold tracking-[0.18em] uppercase whitespace-nowrap px-6"
            >
              {MARQUEE_TEXT}
            </span>
          ))}
        </div>
      </div>

      {/* Main 64px Sticky Bar */}
      <div className="bg-canvas/95 backdrop-blur-sm border-b-2 border-ink h-16">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Left: Mobile Menu + Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden w-9 h-9 border-2 border-ink bg-surface flex items-center justify-center shadow-brutal-sm active:translate-x-[1px] active:translate-y-[1px]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" strokeWidth={2.5} />
            </button>

            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-8 h-8 border-2 border-ink bg-pop text-ink flex items-center justify-center shadow-[2px_2px_0_#0B1F3A] group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">
                <svg
                  viewBox="0 0 32 32"
                  className="w-5 h-5"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5 7H10.5V20.5H16.5V25H5V7Z"
                    fill="currentColor"
                  />
                  <path
                    d="M15.5 7H20.8L23 16.5L25.2 7H29L24.9 25H20.9L15.5 7Z"
                    fill="currentColor"
                  />
                </svg>
              </div>
              <div className="leading-none">
                <span className="font-display font-black text-sm sm:text-base tracking-[0.06em] uppercase block">
                  LE VOID
                </span>
                <span className="font-mono text-[8px] font-bold tracking-[0.2em] text-ink-muted uppercase hidden sm:block">
                  Print Studio
                </span>
              </div>
            </Link>
          </div>

          {/* Center Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            <Link to="/" className={navLinkClass(location.pathname === '/')}>
              Home
            </Link>
            <Link
              to="/shop"
              className={navLinkClass(location.pathname === '/shop')}
            >
              Shop All
            </Link>

            {/* 7-Line Categories Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setCatOpen((prev) => !prev)}
                className={`${navLinkClass(location.pathname.startsWith('/category'))} flex items-center gap-1`}
                aria-expanded={catOpen}
              >
                Categories
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${catOpen ? 'rotate-180' : ''}`}
                  strokeWidth={2.5}
                />
              </button>

              {catOpen && (
                <div className="absolute left-0 top-[calc(100%+10px)] w-[360px] bg-surface border-2 border-ink shadow-brutal-md p-3 z-50">
                  <div className="flex items-center justify-between border-b-2 border-ink pb-2 mb-2 px-1">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-secondary">
                      Browse Studio Lines
                    </span>
                    <span className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] bg-pop text-ink px-1.5 py-0.5 border border-ink">
                      7 LINES
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {CATEGORIES.map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/category/${cat.slug}`}
                        className="flex items-center justify-between px-2.5 py-2 border border-transparent hover:border-ink hover:bg-subtle transition-colors group"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-[10px] font-bold text-accent">
                            {cat.num}
                          </span>
                          <span className="font-sans font-bold text-sm text-ink">
                            {cat.name}
                          </span>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-ink transition-colors" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/contact"
              className={navLinkClass(location.pathname === '/contact')}
            >
              Contact Us
            </Link>
          </nav>

          {/* Right Controls: Search + Account + Bag */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <form onSubmit={handleSearch} className="hidden md:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search prints..."
                className="w-40 xl:w-52 h-9 pl-8 pr-3 bg-surface border-2 border-ink font-mono text-[11px] placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
                aria-label="Search prints"
              />
            </form>

            {isAuthenticated && <NotificationBell />}

            <Link
              to="/account"
              className="h-9 px-2.5 sm:px-3 bg-canvas border-2 border-ink flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] hover:bg-subtle transition-colors shadow-[2px_2px_0_#0B1F3A]"
            >
              <User className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span className="hidden sm:inline">
                {isAuthenticated ? firstName : 'Sign In'}
              </span>
              {isAuthenticated && (
                <span className="w-2 h-2 rounded-full bg-accent border border-ink" title="Signed in" />
              )}
            </Link>

            <Link
              to="/cart"
              className="h-9 px-3 bg-ink text-canvas border-2 border-ink flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] brutal-btn"
              aria-label={`Shopping bag with ${itemCount} items`}
            >
              <ShoppingBag className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span className="hidden sm:inline">Bag</span>
              <span className="min-w-[18px] h-[18px] px-1 bg-pop text-ink text-[10px] font-mono font-bold flex items-center justify-center rounded-none">
                {itemCount}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Slide-Out Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-[300px] max-w-[85vw] h-full bg-canvas border-r-2 border-ink flex flex-col overflow-y-auto shadow-brutal-xl">
            <div className="flex items-center justify-between p-4 border-b-2 border-ink bg-surface">
              <span className="font-display font-black text-sm uppercase tracking-wider">
                LE VOID Menu
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-8 h-8 border-2 border-ink flex items-center justify-center bg-canvas"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b-2 border-ink">
              <form onSubmit={handleSearch} className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder="Search prints..."
                  className="w-full h-10 pl-9 pr-3 bg-surface border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                />
              </form>
            </div>

            <nav className="p-4 space-y-1 border-b-2 border-ink">
              <Link
                to="/"
                className="block py-2.5 px-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-subtle border border-transparent hover:border-ink"
              >
                Home
              </Link>
              <Link
                to="/shop"
                className="block py-2.5 px-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-subtle border border-transparent hover:border-ink"
              >
                Shop All Prints
              </Link>
              <Link
                to="/cart"
                className="flex items-center justify-between py-2.5 px-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-subtle border border-transparent hover:border-ink"
              >
                <span>Shopping Bag</span>
                <span className="bg-accent text-white px-2 py-0.5 text-[10px]">
                  {itemCount}
                </span>
              </Link>
              <Link
                to="/account"
                className="block py-2.5 px-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-subtle border border-transparent hover:border-ink"
              >
                {isAuthenticated ? `Account (${firstName})` : 'Sign In / Account'}
              </Link>
              <Link
                to="/contact"
                className="block py-2.5 px-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-subtle border border-transparent hover:border-ink"
              >
                Contact Us
              </Link>
            </nav>

            <div className="p-4 border-b-2 border-ink">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-secondary">
                  Categories
                </span>
                <span className="font-mono text-[9px] font-bold bg-ink text-canvas px-1.5 py-0.5">
                  7 LINES
                </span>
              </div>
              <div className="space-y-1">
                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    to={`/category/${cat.slug}`}
                    className="flex items-center gap-2.5 py-1.5 px-2 hover:bg-subtle font-sans text-sm font-semibold"
                  >
                    <span className="font-mono text-[10px] font-bold text-accent">
                      {cat.num}
                    </span>
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="p-4 mt-auto">
              <div className="bg-pop text-ink border-2 border-ink p-3.5 shadow-brutal-sm -rotate-1">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider">
                  First Order Perk
                </p>
                <p className="font-display font-black text-base mt-0.5">
                  CODE: FIRST10
                </p>
                <p className="font-sans text-xs mt-1 text-white/90">
                  10% off your subtotal + free shipping above ₹1,499.
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
