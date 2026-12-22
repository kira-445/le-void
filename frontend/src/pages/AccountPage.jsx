import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Eye,
  EyeOff,
  Heart,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  Radio,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import api from '../api/client.js';
import { FALLBACK_IMG_SVG, formatINR } from '../data/catalogMeta.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const VALID_TABS = ['overview', 'orders', 'notifications', 'inquiries', 'wishlist', 'addresses'];

const formatTimeAgo = (iso) => {
  if (!iso) return '';
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export default function AccountPage() {
  const { user, isAuthenticated, loading, login, register, demoLogin, logout, addAddress } =
    useAuth();
  const {
    notifications,
    unreadCount,
    streamStatus,
    syncTicks,
    markRead,
    markAllRead,
    deleteNotification,
  } = useNotifications();
  const { wishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // Logged-out auth state
  const [authTab, setAuthTab] = useState('signin');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });

  // Logged-in dashboard state
  const requestedTab = searchParams.get('tab');
  const [dashTab, setDashTab] = useState(
    VALID_TABS.includes(requestedTab) ? requestedTab : 'overview'
  );
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [inquiries, setInquiries] = useState([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [sendingReplyId, setSendingReplyId] = useState(null);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    name: '',
    phone: '',
    line: '',
    city: '',
    pin: '',
  });
  const [savingAddr, setSavingAddr] = useState(false);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (VALID_TABS.includes(t)) {
      setDashTab(t);
    }
  }, [searchParams]);

  const changeTab = (nextTab) => {
    setDashTab(nextTab);
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const fetchOrders = useCallback(() => {
    if (!isAuthenticated) return;
    setOrdersLoading(true);
    api
      .get('/orders')
      .then((res) => setOrders(res.orders || []))
      .catch(() => {})
      .finally(() => setOrdersLoading(false));
  }, [isAuthenticated]);

  const fetchInquiries = useCallback(() => {
    if (!isAuthenticated) return;
    setInquiriesLoading(true);
    api
      .get('/inquiries/mine')
      .then((res) => setInquiries(res.inquiries || []))
      .catch(() => {})
      .finally(() => setInquiriesLoading(false));
  }, [isAuthenticated]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders, syncTicks.orders]);

  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries, syncTicks.inquiries]);

  const handleUserReply = async (inq) => {
    const message = String(replyDrafts[inq._id] || '').trim();
    if (!message) return;
    setSendingReplyId(inq._id);
    try {
      const res = await api.post(`/inquiries/${inq._id}/reply`, { message });
      setInquiries((prev) => prev.map((i) => (i._id === inq._id ? res.inquiry : i)));
      setReplyDrafts((prev) => ({ ...prev, [inq._id]: '' }));
      showToast('Reply sent to studio support!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not send reply.', 'error');
    } finally {
      setSendingReplyId(null);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (authTab === 'signin') {
        const loggedUser = await login(form.email, form.password);
        showToast(`Welcome back, ${loggedUser.name.split(' ')[0]}!`, 'success');
      } else {
        const createdUser = await register(form);
        showToast(`Account created! Welcome, ${createdUser.name.split(' ')[0]}.`, 'success');
      }
    } catch (err) {
      showToast(err.message || 'Authentication failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setSubmitting(true);
    try {
      const demo = await demoLogin();
      showToast(`Signed in as ${demo.name}!`, 'success');
    } catch (err) {
      showToast(err.message || 'Demo login unavailable. Ensure DB is seeded.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      await addAddress(addrForm);
      setAddrForm({ label: 'Home', name: '', phone: '', line: '', city: '', pin: '' });
      showToast('Shipping address saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not save address.', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-[1440px] mx-auto px-4 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
          Loading account...
        </p>
      </main>
    );
  }

  // Logged-Out View: Sign In / Create Account / One-Click Demo Login
  if (!isAuthenticated) {
    return (
      <main className="bg-canvas paper-grid py-14 px-4 sm:px-6 lg:px-8 min-h-[80vh] flex items-center justify-center">
        <div className="w-full max-w-md bg-surface border-2 border-ink shadow-brutal-xl overflow-hidden">
          <div className="bg-ink text-canvas p-6 border-b-2 border-ink">
            <span className="inline-block font-mono text-[9px] font-bold uppercase tracking-[0.16em] bg-accent text-white px-2 py-0.5 mb-2">
              Studio Member
            </span>
            <h1 className="font-display font-black uppercase text-2xl">
              {authTab === 'signin' ? 'Sign In' : 'Create Account'}
            </h1>
            <p className="font-sans text-xs text-line mt-1">
              Track orders, save addresses, and keep your print wishlist synced.
            </p>
          </div>

          <div className="flex border-b-2 border-ink">
            <button
              type="button"
              onClick={() => setAuthTab('signin')}
              className={`flex-1 py-3 font-mono text-[11px] font-bold uppercase tracking-[0.12em] ${
                authTab === 'signin' ? 'bg-accent text-white' : 'bg-canvas text-ink hover:bg-subtle'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('signup')}
              className={`flex-1 py-3 font-mono text-[11px] font-bold uppercase tracking-[0.12em] border-l-2 border-ink ${
                authTab === 'signup' ? 'bg-accent text-white' : 'bg-canvas text-ink hover:bg-subtle'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="p-6 space-y-4">
            {authTab === 'signup' && (
              <>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full h-11 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                />
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Phone Number (optional)"
                  className="w-full h-11 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                />
              </>
            )}

            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email Address"
              className="w-full h-11 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
            />

            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Password"
                className="w-full h-11 pl-3 pr-11 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 bg-ink text-canvas font-mono text-xs font-bold uppercase tracking-[0.14em] brutal-btn disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : authTab === 'signin'
                ? 'Sign In'
                : 'Create Account'}
            </button>

            {import.meta.env.DEV && (
              <>
                <div className="relative py-1">
                  <div className="border-t border-line" />
                  <span className="bg-surface px-2 font-mono text-[9px] uppercase text-ink-muted absolute left-1/2 -translate-x-1/2 -top-1.5">
                    Quick Access (Dev Only)
                  </span>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDemoLogin}
                  className="w-full h-11 bg-subtle text-ink font-mono text-[11px] font-bold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 brutal-btn hover:bg-rail disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  Demo Login (aarav@studio.in)
                </button>
              </>
            )}
          </form>
        </div>
      </main>
    );
  }

  // Logged-In Dashboard
  return (
    <main className="bg-canvas py-10 px-4 sm:px-6 lg:px-8 min-h-screen">
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-ink pb-6 mb-8">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent mb-1">
              Studio Account
            </p>
            <h1 className="font-display font-black uppercase text-3xl sm:text-4xl">
              Hi, {user.name.split(' ')[0]}
            </h1>
            <p className="font-mono text-xs text-ink-muted mt-1">{user.email}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              showToast('Signed out.', 'info');
            }}
            className="h-10 px-4 bg-surface text-ink font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-2 brutal-btn self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5 text-accent" />
            Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 bg-surface border-2 border-ink shadow-brutal-sm p-3 space-y-1">
            {[
              { id: 'overview', label: 'Overview', icon: User },
              { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
              {
                id: 'notifications',
                label: 'Notifications',
                icon: Bell,
                badge: unreadCount,
              },
              { id: 'inquiries', label: `Support (${inquiries.length})`, icon: MessageSquare },
              { id: 'wishlist', label: `Wishlist (${wishlist.length})`, icon: Heart },
              { id: 'addresses', label: `Addresses (${user.addresses?.length || 0})`, icon: MapPin },
            ].map((item) => {
              const Icon = item.icon;
              const active = dashTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider border-2 transition-colors ${
                    active
                      ? 'bg-ink text-canvas border-ink'
                      : 'border-transparent text-ink hover:bg-subtle'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-accent' : 'text-ink-muted'}`} />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 bg-accent text-white text-[9px] font-mono font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
            <div className="pt-2 mt-2 border-t border-line px-2 flex items-center justify-between font-mono text-[9px] uppercase text-ink-muted">
              <span>Live Updates</span>
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  streamStatus === 'live' ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                <Radio className="w-2.5 h-2.5" />
                {streamStatus === 'live' ? 'Live' : 'Sync'}
              </span>
            </div>
          </aside>

          {/* Main Dashboard Panel */}
          <section className="lg:col-span-9 space-y-6">
            {dashTab === 'overview' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => changeTab('orders')}
                  className="bg-surface border-2 border-ink shadow-brutal-sm p-5 text-left hover:bg-subtle/50"
                >
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">Orders</p>
                  <p className="font-display font-black text-3xl mt-1">{orders.length}</p>
                </button>
                <button
                  type="button"
                  onClick={() => changeTab('notifications')}
                  className="bg-surface border-2 border-ink shadow-brutal-sm p-5 text-left hover:bg-subtle/50"
                >
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">Unread Alerts</p>
                  <p className="font-display font-black text-3xl mt-1 text-accent">{unreadCount}</p>
                </button>
                <button
                  type="button"
                  onClick={() => changeTab('inquiries')}
                  className="bg-surface border-2 border-ink shadow-brutal-sm p-5 text-left hover:bg-subtle/50"
                >
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">Support Tickets</p>
                  <p className="font-display font-black text-3xl mt-1">{inquiries.length}</p>
                </button>
                <button
                  type="button"
                  onClick={() => changeTab('wishlist')}
                  className="bg-surface border-2 border-ink shadow-brutal-sm p-5 text-left hover:bg-subtle/50"
                >
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">Wishlist</p>
                  <p className="font-display font-black text-3xl mt-1">{wishlist.length}</p>
                </button>
              </div>
            )}

            {dashTab === 'orders' && (
              <div className="space-y-4">
                {ordersLoading ? (
                  <p className="font-mono text-xs text-ink-muted">Loading orders...</p>
                ) : orders.length === 0 ? (
                  <div className="bg-surface border-2 border-ink p-8 text-center">
                    <p className="font-display font-black uppercase text-xl">No Orders Yet</p>
                    <Link
                      to="/shop"
                      className="mt-4 inline-flex h-10 px-5 items-center bg-ink text-canvas font-mono text-[11px] font-bold uppercase brutal-btn"
                    >
                      Start Exploring
                    </Link>
                  </div>
                ) : (
                  orders.map((order) => (
                    <div key={order._id} className="bg-surface border-2 border-ink shadow-brutal-sm p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                        <div>
                          <span className="font-display font-black text-base">{order.orderId}</span>
                          <span className="ml-3 font-mono text-[10px] uppercase bg-subtle px-2 py-0.5 border border-ink">
                            {order.status}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-bold text-accent">
                          {order.paymentMethod} · {order.paymentStatus} · {formatINR(order.total)}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {order.items?.map((item, i) => (
                          <p key={i} className="font-sans text-sm text-ink-secondary">
                            <strong className="text-ink">{item.qty}×</strong> {item.name} ({item.color}, {item.size})
                          </p>
                        ))}
                      </div>
                      {(order.transactionId || order.trackingId || order.adminNote) && (
                        <div className="p-3 bg-canvas border border-ink/40 space-y-1 text-xs">
                          {order.transactionId && (
                            <p className="font-mono">
                              <strong className="uppercase text-ink-muted">Transaction ID:</strong>{' '}
                              <span className="text-ink font-bold">{order.transactionId}</span>
                            </p>
                          )}
                          {order.trackingId && (
                            <p className="font-mono">
                              <strong className="uppercase text-ink-muted">Tracking:</strong>{' '}
                              <span className="text-accent font-bold">{order.trackingId}</span>
                            </p>
                          )}
                          {order.adminNote && (
                            <p className="font-sans text-ink-secondary">
                              <strong className="text-ink">Studio Note:</strong> {order.adminNote}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {dashTab === 'notifications' && (
              <div className="bg-surface border-2 border-ink shadow-brutal-sm overflow-hidden">
                <div className="p-4 bg-ink text-canvas flex items-center justify-between gap-3">
                  <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em]">
                    Notifications ({unreadCount} unread)
                  </h2>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="font-mono text-[10px] font-bold uppercase text-accent hover:underline inline-flex items-center gap-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="divide-y divide-line">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <p className="font-mono text-xs uppercase text-ink-muted">No notifications yet.</p>
                      <p className="font-sans text-xs text-ink-secondary mt-1">
                        Updates from our print studio appear here in real time.
                      </p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`p-4 flex items-start gap-3 ${
                          n.isRead ? 'bg-surface' : 'bg-accent/5'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (!n.isRead) markRead(n._id);
                            if (n.link) navigate(n.link);
                          }}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {!n.isRead && <span className="w-2 h-2 rounded-full bg-accent shrink-0" />}
                            <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 bg-subtle border border-ink/40">
                              {n.type.replace('_', ' ')}
                            </span>
                            <span className="font-mono text-[10px] text-ink-muted ml-auto">
                              {formatTimeAgo(n.createdAt)}
                            </span>
                          </div>
                          <p className="font-sans font-bold text-sm">{n.title}</p>
                          <p className="font-sans text-xs text-ink-secondary mt-0.5">{n.message}</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNotification(n._id)}
                          className="p-1.5 text-ink-muted hover:text-accent shrink-0"
                          aria-label="Delete notification"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {dashTab === 'inquiries' && (
              <div className="space-y-4">
                {inquiriesLoading ? (
                  <p className="font-mono text-xs text-ink-muted">Loading support tickets...</p>
                ) : inquiries.length === 0 ? (
                  <div className="bg-surface border-2 border-ink p-8 text-center">
                    <p className="font-display font-black uppercase text-xl">No Support Tickets</p>
                    <p className="font-sans text-sm text-ink-secondary mt-1">
                      Need custom prints or order help? Send us a message from Contact Us.
                    </p>
                    <Link
                      to="/contact"
                      className="mt-4 inline-flex h-10 px-5 items-center bg-ink text-canvas font-mono text-[11px] font-bold uppercase brutal-btn"
                    >
                      Contact Studio
                    </Link>
                  </div>
                ) : (
                  inquiries.map((inq) => (
                    <div key={inq._id} className="bg-surface border-2 border-ink shadow-brutal-sm p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
                        <div>
                          <span className="font-display font-black text-sm">{inq.ticketId}</span>
                          <span className="ml-2 font-mono text-[9px] font-bold uppercase px-2 py-0.5 bg-subtle border border-ink">
                            {inq.status}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-ink-muted">
                          {formatTimeAgo(inq.createdAt)}
                        </span>
                      </div>
                      <p className="font-sans font-bold text-sm">{inq.topic}</p>
                      <p className="p-3 bg-canvas border border-ink/40 font-sans text-sm whitespace-pre-wrap">
                        {inq.message}
                      </p>

                      {inq.replies?.length > 0 && (
                        <div className="space-y-2 pl-3 border-l-2 border-accent">
                          {inq.replies.map((r, idx) => (
                            <div
                              key={idx}
                              className={`p-2.5 border text-xs ${
                                r.sender === 'admin'
                                  ? 'bg-ink text-canvas border-ink'
                                  : 'bg-subtle text-ink border-ink/40'
                              }`}
                            >
                              <p className="font-mono text-[9px] uppercase opacity-75 mb-0.5">
                                {r.sender === 'admin' ? 'LE VOID Studio' : 'You'} · {formatTimeAgo(r.createdAt)}
                              </p>
                              <p className="whitespace-pre-wrap">{r.message}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDrafts[inq._id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [inq._id]: e.target.value }))
                          }
                          placeholder="Write a follow-up reply..."
                          className="flex-1 h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm"
                        />
                        <button
                          type="button"
                          disabled={sendingReplyId === inq._id}
                          onClick={() => handleUserReply(inq)}
                          className="h-10 px-4 bg-accent text-white font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 brutal-btn disabled:opacity-60"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Reply
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {dashTab === 'wishlist' && (
              <div>
                {wishlist.length === 0 ? (
                  <div className="bg-surface border-2 border-ink p-8 text-center">
                    <p className="font-display font-black uppercase text-xl">Wishlist Empty</p>
                    <p className="font-sans text-sm text-ink-secondary mt-1">
                      Tap the heart on any print to save it for later.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                    {wishlist.map((item) => (
                      <div key={item.slug} className="bg-surface border-2 border-ink shadow-brutal-sm overflow-hidden flex flex-col">
                        <Link to={`/product/${item.slug}`} className="aspect-square bg-subtle border-b-2 border-ink overflow-hidden">
                          <img
                            src={item.img}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_IMG_SVG;
                            }}
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <Link to={`/product/${item.slug}`} className="font-sans font-bold text-sm hover:text-accent">
                              {item.name}
                            </Link>
                            <p className="font-display font-black text-sm mt-1">
                              {formatINR(item.price)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(item)}
                            className="font-mono text-[10px] font-bold uppercase text-accent hover:underline self-start"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {dashTab === 'addresses' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {user.addresses?.map((addr) => (
                    <div key={addr._id} className="bg-surface border-2 border-ink shadow-brutal-sm p-4">
                      <span className="inline-block font-mono text-[9px] font-bold uppercase bg-ink text-canvas px-2 py-0.5 mb-2">
                        {addr.label}
                      </span>
                      <p className="font-sans font-bold text-sm">{addr.name}</p>
                      <p className="font-sans text-sm text-ink-secondary">{addr.line}</p>
                      <p className="font-sans text-sm text-ink-secondary">
                        {addr.city} — {addr.pin}
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted mt-1">{addr.phone}</p>
                    </div>
                  ))}
                </div>

                {/* Add New Address Form */}
                <form
                  onSubmit={handleAddAddress}
                  className="bg-surface border-2 border-ink shadow-brutal-sm p-6 space-y-4"
                >
                  <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] flex items-center gap-2">
                    <Plus className="w-4 h-4 text-accent" />
                    Add New Address
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={addrForm.label}
                      onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                      placeholder="Label (Home / Studio)"
                      className="h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={addrForm.name}
                      onChange={(e) => setAddrForm({ ...addrForm, name: e.target.value })}
                      placeholder="Recipient Name"
                      className="h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm"
                    />
                    <input
                      type="tel"
                      required
                      value={addrForm.phone}
                      onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                      placeholder="Phone"
                      className="h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={addrForm.line}
                    onChange={(e) => setAddrForm({ ...addrForm, line: e.target.value })}
                    placeholder="Street Address"
                    className="w-full h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      placeholder="City"
                      className="h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={addrForm.pin}
                      onChange={(e) => setAddrForm({ ...addrForm, pin: e.target.value })}
                      placeholder="PIN Code"
                      className="h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingAddr}
                    className="h-10 px-5 bg-ink text-canvas font-mono text-[11px] font-bold uppercase tracking-wider brutal-btn disabled:opacity-60"
                  >
                    {savingAddr ? 'Saving...' : 'Save Address'}
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
