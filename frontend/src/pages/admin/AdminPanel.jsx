import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Package,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import adminApi, { getAdminToken, setAdminToken } from '../../api/adminClient.js';
import { connectNotificationStream } from '../../utils/sseStream.js';
import { FALLBACK_IMG_SVG, formatINR } from '../../data/catalogMeta.js';
import { useToast } from '../../context/ToastContext.jsx';
import AdminProductModal from './AdminProductModal.jsx';

const ORDER_STATUSES = ['In Production', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED'];
const INQUIRY_STATUSES = ['Open', 'In Progress', 'Resolved'];

const STATUS_BADGE = {
  'In Production': 'bg-amber-100 text-amber-900 border-amber-900/40',
  Packed: 'bg-blue-100 text-blue-900 border-blue-900/40',
  Shipped: 'bg-indigo-100 text-indigo-900 border-indigo-900/40',
  Delivered: 'bg-emerald-100 text-emerald-900 border-emerald-900/40',
  Cancelled: 'bg-red-100 text-red-900 border-red-900/40',
  Open: 'bg-accent/15 text-accent border-accent',
  'In Progress': 'bg-amber-100 text-amber-900 border-amber-900/40',
  Resolved: 'bg-emerald-100 text-emerald-900 border-emerald-900/40',
  PAID: 'bg-emerald-100 text-emerald-900 border-emerald-900/40',
  PENDING: 'bg-amber-100 text-amber-900 border-amber-900/40',
  FAILED: 'bg-red-100 text-red-900 border-red-900/40',
};

const formatTimeAgo = (iso) => {
  if (!iso) return '';
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export default function AdminPanel({ adminPath }) {
  const { showToast } = useToast();

  // Auth state
  const [token, setToken] = useState(() => getAdminToken());
  const [adminUser, setAdminUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(Boolean(getAdminToken()));
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  // Navigation & stream
  const [tab, setTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [streamStatus, setStreamStatus] = useState('idle');

  // Data state
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentInquiries, setRecentInquiries] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [users, setUsers] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingData, setLoadingData] = useState(false);

  // Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState('all');
  const [notifUnreadOnly, setNotifUnreadOnly] = useState(false);
  const [userSubTab, setUserSubTab] = useState('users');

  // Active edits/modals
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [orderDrafts, setOrderDrafts] = useState({});
  const [savingOrderId, setSavingOrderId] = useState(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [inquiryDrafts, setInquiryDrafts] = useState({});
  const [savingInquiryId, setSavingInquiryId] = useState(null);

  // Send notification form
  const [sendForm, setSendForm] = useState({
    target: 'all',
    userId: '',
    email: '',
    title: '',
    message: '',
    link: '/shop',
  });
  const [sendingNotif, setSendingNotif] = useState(false);

  const handleLogout = useCallback(() => {
    setAdminToken('');
    setToken('');
    setAdminUser(null);
    setStreamStatus('idle');
  }, []);

  // Verify existing admin token on mount
  useEffect(() => {
    if (!token) {
      setAuthChecking(false);
      return;
    }
    adminApi
      .get('/admin/me')
      .then((res) => setAdminUser(res.admin))
      .catch(() => handleLogout())
      .finally(() => setAuthChecking(false));
  }, [token, handleLogout]);

  const fetchStats = useCallback(async () => {
    const res = await adminApi.get('/admin/stats');
    setStats(res.stats);
    setRecentOrders(res.recentOrders || []);
    setRecentInquiries(res.recentInquiries || []);
    setUnreadCount(Number(res.stats?.unreadNotifications || 0));
  }, []);

  const fetchOrders = useCallback(async () => {
    const params = new URLSearchParams();
    if (orderStatusFilter !== 'all') params.set('status', orderStatusFilter);
    if (orderSearch.trim()) params.set('q', orderSearch.trim());
    const res = await adminApi.get(`/admin/orders?${params.toString()}`);
    setOrders(res.orders || []);
  }, [orderStatusFilter, orderSearch]);

  const fetchProducts = useCallback(async () => {
    const params = new URLSearchParams();
    if (lowStockOnly) params.set('lowStock', 'true');
    if (productSearch.trim()) params.set('q', productSearch.trim());
    const res = await adminApi.get(`/admin/products?${params.toString()}`);
    setProducts(res.products || []);
  }, [lowStockOnly, productSearch]);

  const fetchInquiries = useCallback(async () => {
    const params = new URLSearchParams();
    if (inquiryStatusFilter !== 'all') params.set('status', inquiryStatusFilter);
    const res = await adminApi.get(`/admin/inquiries?${params.toString()}`);
    setInquiries(res.inquiries || []);
  }, [inquiryStatusFilter]);

  const fetchUsersAndSubscribers = useCallback(async () => {
    const [uRes, sRes] = await Promise.all([
      adminApi.get('/admin/users'),
      adminApi.get('/admin/subscribers'),
    ]);
    setUsers(uRes.users || []);
    setSubscribers(sRes.subscribers || []);
  }, []);

  const fetchNotifications = useCallback(async () => {
    const res = await adminApi.get(`/admin/notifications?unreadOnly=${notifUnreadOnly}`);
    setNotifications(res.notifications || []);
    setUnreadCount(Number(res.unreadCount || 0));
  }, [notifUnreadOnly]);

  const loadAll = useCallback(async () => {
    if (!adminUser) return;
    setLoadingData(true);
    try {
      await Promise.all([
        fetchStats(),
        fetchOrders(),
        fetchProducts(),
        fetchInquiries(),
        fetchUsersAndSubscribers(),
        fetchNotifications(),
      ]);
    } catch (err) {
      if (err.status === 401) handleLogout();
      else showToast(err.message || 'Failed to load admin data.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [
    adminUser,
    fetchStats,
    fetchOrders,
    fetchProducts,
    fetchInquiries,
    fetchUsersAndSubscribers,
    fetchNotifications,
    handleLogout,
    showToast,
  ]);

  useEffect(() => {
    if (adminUser) loadAll();
  }, [adminUser]); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-run filtered list fetches when filters change
  useEffect(() => {
    if (adminUser) fetchOrders().catch(() => {});
  }, [adminUser, orderStatusFilter, orderSearch, fetchOrders]);

  useEffect(() => {
    if (adminUser) fetchProducts().catch(() => {});
  }, [adminUser, lowStockOnly, productSearch, fetchProducts]);

  useEffect(() => {
    if (adminUser) fetchInquiries().catch(() => {});
  }, [adminUser, inquiryStatusFilter, fetchInquiries]);

  useEffect(() => {
    if (adminUser) fetchNotifications().catch(() => {});
  }, [adminUser, notifUnreadOnly, fetchNotifications]);

  // Live SSE cross-notification stream for Admin
  useEffect(() => {
    if (!adminUser || !token) return undefined;

    const cleanup = connectNotificationStream({
      endpoint: '/admin/notifications/stream',
      token,
      onStatusChange: (status) => {
        setStreamStatus(status);
        if (status === 'unauthorized') handleLogout();
      },
      onEvent: (event, payload) => {
        if (event === 'notification' && payload?._id) {
          setNotifications((prev) => {
            if (prev.some((n) => n._id === payload._id)) return prev;
            return [payload, ...prev].slice(0, 100);
          });
          setUnreadCount((prev) => prev + 1);
          showToast(`${payload.title} — ${payload.message}`, 'success', 5200);
        } else if (event === 'sync' && payload?.scope) {
          fetchStats().catch(() => {});
          if (payload.scope === 'orders') fetchOrders().catch(() => {});
          if (payload.scope === 'inquiries') fetchInquiries().catch(() => {});
          if (payload.scope === 'products') fetchProducts().catch(() => {});
          if (payload.scope === 'users') fetchUsersAndSubscribers().catch(() => {});
        }
      },
    });

    return cleanup;
  }, [
    adminUser,
    token,
    handleLogout,
    showToast,
    fetchStats,
    fetchOrders,
    fetchInquiries,
    fetchProducts,
    fetchUsersAndSubscribers,
  ]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const res = await adminApi.post('/admin/login', {
        path: adminPath,
        username: loginForm.username,
        password: loginForm.password,
      });
      setAdminToken(res.token);
      setToken(res.token);
      setAdminUser(res.admin);
      setLoginForm({ username: '', password: '' });
      showToast('Admin session authenticated.', 'success');
    } catch (err) {
      showToast(err.message || 'Invalid credentials.', 'error');
    } finally {
      setLoggingIn(false);
    }
  };

  const getOrderDraft = (order) =>
    orderDrafts[order._id] || {
      status: order.status,
      paymentStatus: order.paymentStatus,
      trackingId: order.trackingId || '',
      adminNote: order.adminNote || '',
    };

  const handleSaveOrder = async (order) => {
    const draft = getOrderDraft(order);
    setSavingOrderId(order._id);
    try {
      const res = await adminApi.put(`/admin/orders/${order._id}`, draft);
      setOrders((prev) => prev.map((o) => (o._id === order._id ? res.order : o)));
      fetchStats().catch(() => {});
      showToast(`Order ${order.orderId} updated — customer notified!`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update order.', 'error');
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleSaveProduct = async (payload) => {
    setSavingProduct(true);
    try {
      if (editingProduct) {
        const res = await adminApi.put(`/admin/products/${editingProduct._id}`, payload);
        setProducts((prev) => prev.map((p) => (p._id === editingProduct._id ? res.product : p)));
        showToast('Product updated.', 'success');
      } else {
        const res = await adminApi.post('/admin/products', payload);
        setProducts((prev) => [res.product, ...prev]);
        showToast('Product created.', 'success');
      }
      setProductModalOpen(false);
      setEditingProduct(null);
      fetchStats().catch(() => {});
    } catch (err) {
      showToast(err.message || 'Failed to save product.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return;
    try {
      await adminApi.delete(`/admin/products/${product._id}`);
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
      fetchStats().catch(() => {});
      showToast('Product deleted.', 'info');
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  };

  const handleQuickStock = async (product, delta) => {
    const nextStock = Math.max(0, Number(product.stock || 0) + delta);
    try {
      const res = await adminApi.put(`/admin/products/${product._id}`, { stock: nextStock });
      setProducts((prev) => prev.map((p) => (p._id === product._id ? res.product : p)));
      fetchStats().catch(() => {});
    } catch (err) {
      showToast(err.message || 'Stock update failed.', 'error');
    }
  };

  const getInquiryDraft = (inq) =>
    inquiryDrafts[inq._id] || { status: inq.status, reply: '' };

  const handleReplyInquiry = async (inq) => {
    const draft = getInquiryDraft(inq);
    if (!draft.reply.trim() && draft.status === inq.status) {
      showToast('Enter a reply or change status first.', 'info');
      return;
    }
    setSavingInquiryId(inq._id);
    try {
      const res = await adminApi.put(`/admin/inquiries/${inq._id}`, {
        status: draft.status,
        reply: draft.reply.trim(),
      });
      setInquiries((prev) => prev.map((item) => (item._id === inq._id ? res.inquiry : item)));
      setInquiryDrafts((prev) => ({
        ...prev,
        [inq._id]: { status: res.inquiry.status, reply: '' },
      }));
      fetchStats().catch(() => {});
      showToast(`Ticket ${inq.ticketId} updated — user notified!`, 'success');
    } catch (err) {
      showToast(err.message || 'Reply failed.', 'error');
    } finally {
      setSavingInquiryId(null);
    }
  };

  const handleMarkNotifRead = async (id) => {
    try {
      const res = await adminApi.put(`/admin/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount(Number(res.unreadCount || 0));
    } catch {
      // ignore
    }
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      await adminApi.put('/admin/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showToast('All admin notifications marked read.', 'success');
    } catch {
      // ignore
    }
  };

  const handleDeleteNotif = async (id) => {
    try {
      const res = await adminApi.delete(`/admin/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      setUnreadCount(Number(res.unreadCount || 0));
    } catch {
      // ignore
    }
  };

  const handleSendNotification = async (e) => {
    e.preventDefault();
    setSendingNotif(true);
    try {
      const res = await adminApi.post('/admin/notifications/send', sendForm);
      showToast(res.message || 'Notification sent!', 'success');
      setSendForm((prev) => ({ ...prev, title: '', message: '' }));
    } catch (err) {
      showToast(err.message || 'Failed to send notification.', 'error');
    } finally {
      setSendingNotif(false);
    }
  };

  const openDirectMessage = (user) => {
    setSendForm({
      target: 'user',
      userId: user._id,
      email: user.email,
      title: '',
      message: '',
      link: '/account?tab=notifications',
    });
    setTab('notifications');
  };

  const copySubscribers = () => {
    const list = subscribers.map((s) => s.email).join(', ');
    if (!list) return;
    navigator.clipboard?.writeText(list);
    showToast(`Copied ${subscribers.length} subscriber email(s).`, 'success');
  };

  const navItems = useMemo(
    () => [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: stats?.activeOrders || 0 },
      { id: 'products', label: 'Products', icon: Package, badge: stats?.lowStockCount || 0, warn: true },
      { id: 'inquiries', label: 'Inquiries', icon: MessageSquare, badge: stats?.openInquiries || 0 },
      { id: 'users', label: 'Users', icon: Users, badge: stats?.totalUsers || 0 },
      { id: 'notifications', label: 'Alerts & Send', icon: Bell, badge: unreadCount, accent: true },
    ],
    [stats, unreadCount]
  );

  // Auth loading state
  if (authChecking) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
          Verifying admin session...
        </p>
      </div>
    );
  }

  // Admin Login Gate (env-verified)
  if (!adminUser) {
    return (
      <main className="min-h-screen bg-ink paper-grid flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-surface border-2 border-ink shadow-[8px_8px_0_#FFD23F] overflow-hidden">
          <div className="bg-ink text-canvas p-6 border-b-2 border-ink">
            <div className="inline-flex items-center gap-1.5 bg-pop text-ink font-mono text-[9px] font-bold uppercase tracking-[0.18em] px-2 py-0.5 mb-3">
              <ShieldCheck className="w-3 h-3" />
              Restricted Console
            </div>
            <h1 className="font-display font-black uppercase text-2xl tracking-tight">
              LE VOID Ops
            </h1>
            <p className="font-sans text-xs text-line mt-1">
              Sign in with your studio admin credentials configured in the server environment.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-secondary block mb-1">
                Admin Username
              </span>
              <input
                type="text"
                required
                autoComplete="username"
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                placeholder="Enter username"
                className="w-full h-11 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
            </label>

            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-secondary block mb-1">
                Admin Password
              </span>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter password"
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
            </label>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full h-11 bg-ink text-canvas font-mono text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 brutal-btn disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5 text-accent" />
              {loggingIn ? 'Authenticating...' : 'Enter Command Center'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  // Authenticated Admin Command Center
  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row text-ink">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-ink text-canvas border-r-2 border-ink flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-canvas/15 flex items-center justify-between">
          <div>
            <span className="inline-block bg-pop text-ink font-mono text-[8px] font-bold uppercase tracking-[0.18em] px-1.5 py-0.5 mb-1.5">
              Admin Console
            </span>
            <h2 className="font-display font-black uppercase text-lg tracking-wide leading-none">
              LE VOID
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-canvas/70 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider border-2 transition-colors ${
                  active
                    ? 'bg-accent text-white border-accent'
                    : 'border-transparent text-line hover:bg-canvas/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span
                    className={`min-w-[20px] h-5 px-1.5 text-[9px] font-mono font-bold flex items-center justify-center ${
                      active
                        ? 'bg-ink text-white'
                        : item.accent
                        ? 'bg-accent text-white'
                        : item.warn
                        ? 'bg-amber-400 text-ink'
                        : 'bg-canvas/20 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-canvas/15 space-y-2.5">
          <div className="flex items-center justify-between px-2 py-1.5 bg-canvas/5 border border-canvas/15">
            <span className="font-mono text-[9px] uppercase tracking-wider text-line">
              Live Feed
            </span>
            <span
              className={`inline-flex items-center gap-1 font-mono text-[9px] font-bold uppercase ${
                streamStatus === 'live' ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              <Radio className="w-3 h-3" />
              {streamStatus === 'live' ? 'Live' : 'Sync'}
            </span>
          </div>
          <p className="font-mono text-[10px] text-line/80 px-1 truncate">
            Signed in: <span className="text-white">{adminUser.username}</span>
          </p>
          <div className="flex gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex-1 h-9 border border-canvas/30 font-mono text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 hover:bg-canvas/10"
            >
              <ExternalLink className="w-3 h-3" />
              Store
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 h-9 bg-accent/90 hover:bg-accent text-white font-mono text-[10px] font-bold uppercase flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3 h-3" />
              Exit
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 bg-surface border-b-2 border-ink px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-9 h-9 border-2 border-ink bg-canvas flex items-center justify-center"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-black uppercase text-base sm:text-xl truncate">
                {navItems.find((n) => n.id === tab)?.label || 'Overview'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadAll()}
              disabled={loadingData}
              className="h-9 px-3 bg-canvas border-2 border-ink font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 hover:bg-subtle disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('notifications')}
              className="relative h-9 w-9 bg-canvas border-2 border-ink flex items-center justify-center hover:bg-subtle"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-accent text-white text-[9px] font-mono font-bold flex items-center justify-center border border-ink">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 flex-1 max-w-[1440px] w-full mx-auto space-y-6">
          {/* ==================== OVERVIEW TAB ==================== */}
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-surface border-2 border-ink shadow-brutal-sm p-5">
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    Total Revenue
                  </p>
                  <p className="font-display font-black text-2xl sm:text-3xl mt-1">
                    {formatINR(stats?.totalRevenue || 0)}
                  </p>
                  <p className="font-mono text-[10px] text-emerald-700 mt-1.5">
                    Paid: {formatINR(stats?.paidRevenue || 0)} · COD: {formatINR(stats?.pendingCodRevenue || 0)}
                  </p>
                </div>
                <div className="bg-surface border-2 border-ink shadow-brutal-sm p-5">
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    Orders
                  </p>
                  <p className="font-display font-black text-2xl sm:text-3xl mt-1">
                    {stats?.totalOrders || 0}
                  </p>
                  <p className="font-mono text-[10px] text-accent mt-1.5">
                    {stats?.activeOrders || 0} active in pipeline
                  </p>
                </div>
                <div className="bg-surface border-2 border-ink shadow-brutal-sm p-5">
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    Catalog & Stock
                  </p>
                  <p className="font-display font-black text-2xl sm:text-3xl mt-1">
                    {stats?.totalProducts || 0}
                  </p>
                  <p className="font-mono text-[10px] text-amber-700 mt-1.5">
                    {stats?.lowStockCount || 0} low stock alert(s)
                  </p>
                </div>
                <div className="bg-surface border-2 border-ink shadow-brutal-sm p-5">
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    Community
                  </p>
                  <p className="font-display font-black text-2xl sm:text-3xl mt-1">
                    {stats?.totalUsers || 0}
                  </p>
                  <p className="font-mono text-[10px] text-ink-secondary mt-1.5">
                    {stats?.totalSubscribers || 0} subscribers · {stats?.openInquiries || 0} open tickets
                  </p>
                </div>
              </div>

              {/* Pipeline Breakdown + Live Users */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-surface border-2 border-ink shadow-brutal-sm p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-line pb-2.5">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-[0.12em]">
                      Order Fulfillment Pipeline
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="font-mono text-[10px] font-bold uppercase text-accent hover:underline"
                    >
                      Manage Orders →
                    </button>
                  </div>
                  <div className="space-y-3">
                    {ORDER_STATUSES.map((st) => {
                      const count = stats?.statusCounts?.[st] || 0;
                      const pct = stats?.totalOrders
                        ? Math.round((count / stats.totalOrders) * 100)
                        : 0;
                      return (
                        <div key={st}>
                          <div className="flex justify-between font-mono text-[10px] font-bold uppercase mb-1">
                            <span>{st}</span>
                            <span>
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-3 bg-subtle border border-ink overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                st === 'Delivered'
                                  ? 'bg-emerald-600'
                                  : st === 'Cancelled'
                                  ? 'bg-red-500'
                                  : 'bg-accent'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-surface border-2 border-ink shadow-brutal-sm p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-line pb-2.5">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-[0.12em]">
                      Low Stock Alerts (≤ 5)
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setLowStockOnly(true);
                        setTab('products');
                      }}
                      className="font-mono text-[10px] font-bold uppercase text-accent hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                  {!stats?.lowStockProducts?.length ? (
                    <p className="font-sans text-sm text-ink-secondary py-4">
                      All products are comfortably stocked.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {stats.lowStockProducts.map((p) => (
                        <div
                          key={p._id}
                          className="flex items-center justify-between gap-2 p-2 bg-canvas border border-ink/40"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={p.img}
                              alt={p.name}
                              onError={(e) => {
                                e.currentTarget.src = FALLBACK_IMG_SVG;
                              }}
                              className="w-9 h-9 object-cover border border-ink shrink-0"
                            />
                            <span className="font-sans text-xs font-bold truncate">{p.name}</span>
                          </div>
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-red-100 text-red-900 border border-red-900/40 shrink-0">
                            {p.stock} left
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Orders & Inquiries */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-surface border-2 border-ink shadow-brutal-sm p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-line pb-2.5">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-[0.12em]">
                      Recent Orders
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="font-mono text-[10px] font-bold uppercase text-accent hover:underline"
                    >
                      See All
                    </button>
                  </div>
                  {recentOrders.length === 0 ? (
                    <p className="font-sans text-sm text-ink-secondary">No orders yet.</p>
                  ) : (
                    <div className="divide-y divide-line">
                      {recentOrders.map((o) => (
                        <div key={o._id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-display font-bold text-xs">{o.orderId}</p>
                            <p className="font-sans text-xs text-ink-secondary truncate">
                              {o.shipping?.name} · {formatTimeAgo(o.createdAt)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono text-xs font-bold">{formatINR(o.total)}</p>
                            <span className={`inline-block font-mono text-[8px] font-bold uppercase px-1.5 py-0.5 border ${STATUS_BADGE[o.status] || ''}`}>
                              {o.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-surface border-2 border-ink shadow-brutal-sm p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-line pb-2.5">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-[0.12em]">
                      Recent Inquiries
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab('inquiries')}
                      className="font-mono text-[10px] font-bold uppercase text-accent hover:underline"
                    >
                      See All
                    </button>
                  </div>
                  {recentInquiries.length === 0 ? (
                    <p className="font-sans text-sm text-ink-secondary">No inquiries yet.</p>
                  ) : (
                    <div className="divide-y divide-line">
                      {recentInquiries.map((inq) => (
                        <div key={inq._id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-mono text-[11px] font-bold">{inq.ticketId}</p>
                            <p className="font-sans text-xs text-ink-secondary truncate">
                              {inq.name} — {inq.topic}
                            </p>
                          </div>
                          <span className={`shrink-0 font-mono text-[8px] font-bold uppercase px-1.5 py-0.5 border ${STATUS_BADGE[inq.status] || ''}`}>
                            {inq.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ==================== ORDERS TAB ==================== */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order ID, customer, email, city, tracking..."
                    className="w-full h-10 pl-9 pr-3 bg-surface border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="h-10 px-3 bg-surface border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                >
                  <option value="all">All Statuses</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {orders.length === 0 ? (
                <div className="bg-surface border-2 border-ink p-10 text-center">
                  <p className="font-mono text-xs uppercase text-ink-muted">No matching orders.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => {
                    const expanded = expandedOrderId === order._id;
                    const draft = getOrderDraft(order);
                    return (
                      <div key={order._id} className="bg-surface border-2 border-ink shadow-brutal-sm">
                        <button
                          type="button"
                          onClick={() => setExpandedOrderId(expanded ? null : order._id)}
                          className="w-full p-4 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-subtle/50 transition-colors"
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-display font-black text-sm">{order.orderId}</span>
                            <span className={`font-mono text-[9px] font-bold uppercase px-2 py-0.5 border ${STATUS_BADGE[order.status] || ''}`}>
                              {order.status}
                            </span>
                            <span className={`font-mono text-[9px] font-bold uppercase px-2 py-0.5 border ${STATUS_BADGE[order.paymentStatus] || ''}`}>
                              {order.paymentMethod} · {order.paymentStatus}
                            </span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-sans text-xs text-ink-secondary hidden sm:inline">
                              {order.shipping?.name} ({order.shipping?.city})
                            </span>
                            <span className="font-display font-black text-sm text-accent">
                              {formatINR(order.total)}
                            </span>
                            <span className="font-mono text-[10px] text-ink-muted">
                              {expanded ? 'Hide ▲' : 'Manage ▼'}
                            </span>
                          </div>
                        </button>

                        {expanded && (
                          <div className="border-t-2 border-ink p-4 bg-canvas/50 grid grid-cols-1 lg:grid-cols-12 gap-5">
                            {/* Items & Shipping */}
                            <div className="lg:col-span-7 space-y-4">
                              <div className="space-y-2">
                                <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                                  Order Items ({order.items?.length || 0})
                                </p>
                                {order.items?.map((item, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-start gap-3 p-2.5 bg-surface border border-ink/40"
                                  >
                                    <img
                                      src={item.img}
                                      alt={item.name}
                                      onError={(e) => {
                                        e.currentTarget.src = FALLBACK_IMG_SVG;
                                      }}
                                      className="w-12 h-12 object-cover border border-ink shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <p className="font-sans font-bold text-sm">
                                        {item.qty}× {item.name}
                                      </p>
                                      <p className="font-mono text-[10px] text-ink-muted">
                                        {item.color} · {item.size} · {formatINR(item.price)}
                                      </p>
                                      {item.customText && (
                                        <p className="font-mono text-[10px] text-accent mt-0.5">
                                          Custom Text: "{item.customText}"
                                        </p>
                                      )}
                                      {item.customArtUrl && (
                                        <a
                                          href={item.customArtUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 font-mono text-[10px] text-accent underline mt-0.5"
                                        >
                                          View Custom Artwork <ExternalLink className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <div className="p-3 bg-surface border border-ink/40 text-xs space-y-0.5">
                                <p className="font-mono text-[9px] font-bold uppercase text-ink-muted mb-1">
                                  Shipping Address
                                </p>
                                <p className="font-bold">{order.shipping?.name}</p>
                                <p>{order.shipping?.address}</p>
                                <p>
                                  {order.shipping?.city} — {order.shipping?.pin}
                                </p>
                                <p className="font-mono text-[10px] text-ink-muted">
                                  {order.shipping?.email || order.userEmail} · {order.shipping?.phone}
                                </p>
                                {order.razorpayPaymentId && (
                                  <p className="font-mono text-[10px] text-emerald-700 pt-1">
                                    Razorpay ID: {order.razorpayPaymentId}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Status Update Form (cross-notifies customer!) */}
                            <div className="lg:col-span-5 bg-surface border-2 border-ink p-4 space-y-3 h-fit">
                              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                                Update & Notify Customer
                              </p>
                              <div className="grid grid-cols-2 gap-2.5">
                                <label className="block">
                                  <span className="font-mono text-[9px] font-bold uppercase block mb-1">
                                    Order Status
                                  </span>
                                  <select
                                    value={draft.status}
                                    onChange={(e) =>
                                      setOrderDrafts((prev) => ({
                                        ...prev,
                                        [order._id]: { ...draft, status: e.target.value },
                                      }))
                                    }
                                    className="w-full h-9 px-2 bg-canvas border-2 border-ink font-mono text-[11px]"
                                  >
                                    {ORDER_STATUSES.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label className="block">
                                  <span className="font-mono text-[9px] font-bold uppercase block mb-1">
                                    Payment Status
                                  </span>
                                  <select
                                    value={draft.paymentStatus}
                                    onChange={(e) =>
                                      setOrderDrafts((prev) => ({
                                        ...prev,
                                        [order._id]: { ...draft, paymentStatus: e.target.value },
                                      }))
                                    }
                                    className="w-full h-9 px-2 bg-canvas border-2 border-ink font-mono text-[11px]"
                                  >
                                    {PAYMENT_STATUSES.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              </div>
                              <label className="block">
                                <span className="font-mono text-[9px] font-bold uppercase block mb-1">
                                  Tracking ID / Courier Link
                                </span>
                                <input
                                  type="text"
                                  value={draft.trackingId}
                                  onChange={(e) =>
                                    setOrderDrafts((prev) => ({
                                      ...prev,
                                      [order._id]: { ...draft, trackingId: e.target.value },
                                    }))
                                  }
                                  placeholder="e.g. DLVR-99881122"
                                  className="w-full h-9 px-2.5 bg-canvas border-2 border-ink font-mono text-[11px]"
                                />
                              </label>
                              <label className="block">
                                <span className="font-mono text-[9px] font-bold uppercase block mb-1">
                                  Note to Customer
                                </span>
                                <textarea
                                  rows={2}
                                  value={draft.adminNote}
                                  onChange={(e) =>
                                    setOrderDrafts((prev) => ({
                                      ...prev,
                                      [order._id]: { ...draft, adminNote: e.target.value },
                                    }))
                                  }
                                  placeholder="Dispatched via BlueDart, arrives in 3 days."
                                  className="w-full p-2.5 bg-canvas border-2 border-ink font-sans text-xs"
                                />
                              </label>
                              <button
                                type="button"
                                disabled={savingOrderId === order._id}
                                onClick={() => handleSaveOrder(order)}
                                className="w-full h-10 bg-ink text-canvas font-mono text-[11px] font-bold uppercase tracking-wider brutal-btn disabled:opacity-60"
                              >
                                {savingOrderId === order._id
                                  ? 'Updating...'
                                  : 'Save & Notify User'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== PRODUCTS TAB ==================== */}
          {tab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="flex flex-1 gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search products by name, slug, category..."
                      className="w-full h-10 pl-9 pr-3 bg-surface border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 px-3 bg-surface border-2 border-ink cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={lowStockOnly}
                      onChange={(e) => setLowStockOnly(e.target.checked)}
                      className="filter-checkbox"
                    />
                    <span className="font-mono text-[10px] font-bold uppercase">Low Stock</span>
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductModalOpen(true);
                  }}
                  className="h-10 px-4 bg-accent text-white font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 brutal-btn shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
                </button>
              </div>

              <div className="bg-surface border-2 border-ink shadow-brutal-sm overflow-x-auto">
                <table className="w-full text-left min-w-[720px]">
                  <thead className="bg-ink text-canvas font-mono text-[10px] uppercase tracking-wider">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3">Flags</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {products.map((p) => (
                      <tr key={p._id} className="hover:bg-subtle/40">
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.img}
                              alt={p.name}
                              onError={(e) => {
                                e.currentTarget.src = FALLBACK_IMG_SVG;
                              }}
                              className="w-11 h-11 object-cover border border-ink shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-sans font-bold text-sm truncate max-w-[230px]">
                                {p.name}
                              </p>
                              <p className="font-mono text-[10px] text-ink-muted">{p.slug}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 font-mono text-xs">{p.category}</td>
                        <td className="p-3 font-mono text-xs font-bold">{formatINR(p.price)}</td>
                        <td className="p-3">
                          <div className="inline-flex items-center border border-ink bg-canvas">
                            <button
                              type="button"
                              onClick={() => handleQuickStock(p, -1)}
                              className="w-7 h-7 font-mono text-xs font-bold hover:bg-subtle"
                            >
                              −
                            </button>
                            <span
                              className={`px-2 font-mono text-xs font-bold ${
                                p.stock <= 5 ? 'text-accent' : 'text-ink'
                              }`}
                            >
                              {p.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickStock(p, 1)}
                              className="w-7 h-7 font-mono text-xs font-bold hover:bg-subtle"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            {p.customisable && (
                              <span className="font-mono text-[8px] font-bold uppercase px-1.5 py-0.5 bg-accent/15 text-accent border border-accent">
                                Custom
                              </span>
                            )}
                            {p.featured && (
                              <span className="font-mono text-[8px] font-bold uppercase px-1.5 py-0.5 bg-ink text-canvas">
                                Featured
                              </span>
                            )}
                            {p.bestseller && (
                              <span className="font-mono text-[8px] font-bold uppercase px-1.5 py-0.5 bg-subtle border border-ink">
                                Best
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p);
                                setProductModalOpen(true);
                              }}
                              className="w-8 h-8 border border-ink bg-canvas hover:bg-subtle inline-flex items-center justify-center"
                              aria-label="Edit product"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p)}
                              className="w-8 h-8 border border-ink bg-canvas hover:bg-accent hover:text-white inline-flex items-center justify-center"
                              aria-label="Delete product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== INQUIRIES TAB ==================== */}
          {tab === 'inquiries' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['all', ...INQUIRY_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setInquiryStatusFilter(st)}
                    className={`h-9 px-3.5 font-mono text-[10px] font-bold uppercase border-2 transition-colors ${
                      inquiryStatusFilter === st
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-surface text-ink border-ink hover:bg-subtle'
                    }`}
                  >
                    {st === 'all' ? 'All Tickets' : st}
                  </button>
                ))}
              </div>

              {inquiries.length === 0 ? (
                <div className="bg-surface border-2 border-ink p-10 text-center">
                  <p className="font-mono text-xs uppercase text-ink-muted">No inquiries found.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {inquiries.map((inq) => {
                    const draft = getInquiryDraft(inq);
                    return (
                      <div key={inq._id} className="bg-surface border-2 border-ink shadow-brutal-sm p-5 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-display font-black text-sm">{inq.ticketId}</span>
                              <span className={`font-mono text-[9px] font-bold uppercase px-2 py-0.5 border ${STATUS_BADGE[inq.status] || ''}`}>
                                {inq.status}
                              </span>
                            </div>
                            <p className="font-sans font-bold text-sm mt-1">
                              {inq.topic} {inq.orderRef && <span className="font-mono text-xs text-accent">({inq.orderRef})</span>}
                            </p>
                            <p className="font-mono text-[10px] text-ink-muted">
                              {inq.name} · {inq.email} · {formatTimeAgo(inq.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="p-3 bg-canvas border border-ink/40 font-sans text-sm whitespace-pre-wrap">
                          {inq.message}
                        </div>

                        {inq.replies?.length > 0 && (
                          <div className="space-y-2 pl-3 border-l-2 border-accent">
                            {inq.replies.map((r, i) => (
                              <div
                                key={i}
                                className={`p-2.5 border text-xs ${
                                  r.sender === 'admin'
                                    ? 'bg-ink text-canvas border-ink'
                                    : 'bg-subtle text-ink border-ink/40'
                                }`}
                              >
                                <p className="font-mono text-[9px] uppercase opacity-75 mb-0.5">
                                  {r.sender === 'admin' ? 'Studio Reply' : r.senderName || 'Customer'} · {formatTimeAgo(r.createdAt)}
                                </p>
                                <p className="whitespace-pre-wrap">{r.message}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1">
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setInquiryDrafts((prev) => ({
                                ...prev,
                                [inq._id]: { ...draft, status: e.target.value },
                              }))
                            }
                            className="sm:col-span-3 h-10 px-2.5 bg-canvas border-2 border-ink font-mono text-[11px]"
                          >
                            {INQUIRY_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={draft.reply}
                            onChange={(e) =>
                              setInquiryDrafts((prev) => ({
                                ...prev,
                                [inq._id]: { ...draft, reply: e.target.value },
                              }))
                            }
                            placeholder="Write reply (sends instant notification + email)..."
                            className="sm:col-span-7 h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm"
                          />
                          <button
                            type="button"
                            disabled={savingInquiryId === inq._id}
                            onClick={() => handleReplyInquiry(inq)}
                            className="sm:col-span-2 h-10 bg-accent text-white font-mono text-[10px] font-bold uppercase inline-flex items-center justify-center gap-1.5 brutal-btn disabled:opacity-60"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Send
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== USERS & SUBSCRIBERS TAB ==================== */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setUserSubTab('users')}
                    className={`h-9 px-4 font-mono text-[10px] font-bold uppercase border-2 ${
                      userSubTab === 'users'
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-surface border-ink hover:bg-subtle'
                    }`}
                  >
                    Registered Users ({users.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserSubTab('subscribers')}
                    className={`h-9 px-4 font-mono text-[10px] font-bold uppercase border-2 ${
                      userSubTab === 'subscribers'
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-surface border-ink hover:bg-subtle'
                    }`}
                  >
                    Newsletter ({subscribers.length})
                  </button>
                </div>

                {userSubTab === 'subscribers' && subscribers.length > 0 && (
                  <button
                    type="button"
                    onClick={copySubscribers}
                    className="h-9 px-3.5 bg-surface border-2 border-ink font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 brutal-btn"
                  >
                    <Copy className="w-3.5 h-3.5 text-accent" />
                    Copy Emails
                  </button>
                )}
              </div>

              {userSubTab === 'users' ? (
                <div className="bg-surface border-2 border-ink shadow-brutal-sm overflow-x-auto">
                  <table className="w-full text-left min-w-[680px]">
                    <thead className="bg-ink text-canvas font-mono text-[10px] uppercase tracking-wider">
                      <tr>
                        <th className="p-3">User</th>
                        <th className="p-3">Phone</th>
                        <th className="p-3">Orders</th>
                        <th className="p-3">Total Spent</th>
                        <th className="p-3">Joined</th>
                        <th className="p-3 text-right">Message</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {users.map((u) => (
                        <tr key={u._id} className="hover:bg-subtle/40">
                          <td className="p-3">
                            <p className="font-sans font-bold text-sm">{u.name}</p>
                            <p className="font-mono text-[10px] text-ink-muted">{u.email}</p>
                          </td>
                          <td className="p-3 font-mono text-xs">{u.phone || '—'}</td>
                          <td className="p-3 font-mono text-xs font-bold">{u.orderCount || 0}</td>
                          <td className="p-3 font-mono text-xs font-bold">
                            {formatINR(u.totalSpent || 0)}
                          </td>
                          <td className="p-3 font-mono text-[10px] text-ink-muted">
                            {formatTimeAgo(u.createdAt)}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => openDirectMessage(u)}
                              className="h-8 px-3 bg-canvas border border-ink font-mono text-[9px] font-bold uppercase inline-flex items-center gap-1 hover:bg-accent hover:text-white transition-colors"
                            >
                              <Mail className="w-3 h-3" />
                              Notify
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-surface border-2 border-ink shadow-brutal-sm p-5">
                  {subscribers.length === 0 ? (
                    <p className="font-mono text-xs uppercase text-ink-muted">No subscribers yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {subscribers.map((sub) => (
                        <div
                          key={sub._id}
                          className="px-3 py-2 bg-canvas border border-ink/40 font-mono text-xs flex items-center justify-between gap-2"
                        >
                          <span className="truncate">{sub.email}</span>
                          <span className="text-[9px] text-ink-muted shrink-0">
                            {formatTimeAgo(sub.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ==================== NOTIFICATIONS & BROADCAST TAB ==================== */}
          {tab === 'notifications' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Send Notification to User(s) */}
              <form
                onSubmit={handleSendNotification}
                className="lg:col-span-5 bg-surface border-2 border-ink shadow-brutal-sm p-5 space-y-4"
              >
                <div className="border-b-2 border-ink pb-3">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-accent">
                    Cross-Notification Sender
                  </span>
                  <h3 className="font-display font-black uppercase text-lg">
                    Push to User Panel
                  </h3>
                  <p className="font-sans text-xs text-ink-secondary mt-0.5">
                    Delivered instantaneously via live stream and persisted in MongoDB.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSendForm({ ...sendForm, target: 'all' })}
                    className={`flex-1 h-9 font-mono text-[10px] font-bold uppercase border-2 ${
                      sendForm.target === 'all'
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-canvas border-ink'
                    }`}
                  >
                    All Users ({users.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSendForm({ ...sendForm, target: 'user' })}
                    className={`flex-1 h-9 font-mono text-[10px] font-bold uppercase border-2 ${
                      sendForm.target === 'user'
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-canvas border-ink'
                    }`}
                  >
                    Specific User
                  </button>
                </div>

                {sendForm.target === 'user' && (
                  <label className="block">
                    <span className="font-mono text-[10px] font-bold uppercase block mb-1">
                      Select Recipient
                    </span>
                    <select
                      required
                      value={sendForm.userId}
                      onChange={(e) => {
                        const matched = users.find((u) => u._id === e.target.value);
                        setSendForm({
                          ...sendForm,
                          userId: e.target.value,
                          email: matched?.email || '',
                        });
                      }}
                      className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs"
                    >
                      <option value="">Choose a user...</option>
                      {users.map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name} ({u.email})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="block">
                  <span className="font-mono text-[10px] font-bold uppercase block mb-1">
                    Title *
                  </span>
                  <input
                    type="text"
                    required
                    value={sendForm.title}
                    onChange={(e) => setSendForm({ ...sendForm, title: e.target.value })}
                    placeholder="e.g. Limited Studio Drop Is Live!"
                    className="w-full h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] font-bold uppercase block mb-1">
                    Message *
                  </span>
                  <textarea
                    required
                    rows={3}
                    value={sendForm.message}
                    onChange={(e) => setSendForm({ ...sendForm, message: e.target.value })}
                    placeholder="Write the message users will see immediately..."
                    className="w-full p-3 bg-canvas border-2 border-ink font-sans text-sm"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] font-bold uppercase block mb-1">
                    Link on Click (optional)
                  </span>
                  <input
                    type="text"
                    value={sendForm.link}
                    onChange={(e) => setSendForm({ ...sendForm, link: e.target.value })}
                    placeholder="/shop or /account?tab=orders"
                    className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs"
                  />
                </label>

                <button
                  type="submit"
                  disabled={sendingNotif}
                  className="w-full h-11 bg-accent text-white font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 brutal-btn disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingNotif
                    ? 'Sending...'
                    : sendForm.target === 'all'
                    ? 'Broadcast to All Users'
                    : 'Send to User'}
                </button>
              </form>

              {/* Incoming Admin Notifications Feed */}
              <div className="lg:col-span-7 bg-surface border-2 border-ink shadow-brutal-sm overflow-hidden">
                <div className="p-4 bg-ink text-canvas flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em]">
                      Live Admin Inbox ({unreadCount} unread)
                    </h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-mono text-[10px] uppercase">
                      <input
                        type="checkbox"
                        checked={notifUnreadOnly}
                        onChange={(e) => setNotifUnreadOnly(e.target.checked)}
                        className="accent-[#157A74]"
                      />
                      Unread only
                    </label>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllNotifsRead}
                        className="font-mono text-[10px] font-bold uppercase text-accent hover:underline inline-flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-line max-h-[600px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-10 text-center">
                      <p className="font-mono text-xs uppercase text-ink-muted">No notifications.</p>
                      <p className="font-sans text-xs text-ink-secondary mt-1">
                        New orders, inquiries, reviews, and sign-ups appear here instantaneously.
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
                            if (!n.isRead) handleMarkNotifRead(n._id);
                            if (n.link && navItems.some((item) => item.id === n.link)) {
                              setTab(n.link);
                            }
                          }}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {!n.isRead && <span className="w-2 h-2 rounded-full bg-accent shrink-0" />}
                            <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 bg-subtle border border-ink/40">
                              {n.type}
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
                          onClick={() => handleDeleteNotif(n._id)}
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
            </div>
          )}
        </main>
      </div>

      {productModalOpen && (
        <AdminProductModal
          product={editingProduct}
          saving={savingProduct}
          onClose={() => {
            setProductModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}
