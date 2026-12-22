import jwt from 'jsonwebtoken';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Inquiry from '../models/Inquiry.js';
import Subscriber from '../models/Subscriber.js';
import Notification from '../models/Notification.js';
import {
  getAdminConfig,
  sha256Hex,
  verifyAdminCredentials,
  verifyAdminPath,
} from '../config/adminConfig.js';
import {
  getLiveConnectionCounts,
  notifyAllUsers,
  notifyUser,
  registerAdminStream,
} from '../utils/notificationHub.js';
import { sendInquiryReplyEmail, sendOrderStatusEmail } from '../config/mailer.js';

const signAdminToken = (cfg) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is missing.');
  }
  return jwt.sign(
    {
      role: 'admin',
      userHash: sha256Hex(cfg.username),
      pathHash: sha256Hex(cfg.path),
    },
    secret,
    { expiresIn: '12h' }
  );
};

// POST /api/admin/verify-path — never reveals the real path, only returns true on exact timing-safe match
export const checkAdminPath = (req, res) => {
  const cfg = getAdminConfig();
  if (!cfg.configured) {
    return res.status(404).json({ valid: false });
  }
  const ok = verifyAdminPath(req.body?.path);
  if (!ok) {
    return res.status(404).json({ valid: false });
  }
  return res.json({ valid: true });
};

// POST /api/admin/login
export const adminLogin = (req, res) => {
  const { path, username, password } = req.body || {};
  const result = verifyAdminCredentials({ path, username, password });

  if (!result.ok) {
    if (result.reason === 'not_configured') {
      return res.status(503).json({
        success: false,
        message: 'Admin environment variables (ADMIN_URL, ADMIN_USERNAME, ADMIN_PASSWORD) are missing.',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid admin credentials.',
    });
  }

  const token = signAdminToken(result.config);
  return res.json({
    success: true,
    token,
    admin: {
      username: result.config.username,
      role: 'admin',
    },
  });
};

// GET /api/admin/me
export const getAdminMe = (req, res) => {
  res.json({ success: true, admin: req.admin });
};

// GET /api/admin/stats
export const getDashboardStats = async (_req, res, next) => {
  try {
    const [
      orders,
      totalProducts,
      lowStockProducts,
      totalUsers,
      totalInquiries,
      openInquiries,
      totalSubscribers,
      unreadNotifications,
      recentOrders,
      recentInquiries,
    ] = await Promise.all([
      Order.find({
        $or: [{ paymentMethod: { $ne: 'QR' } }, { paymentStatus: { $ne: 'PENDING' } }],
      }).select('total status paymentStatus paymentMethod createdAt'),
      Product.countDocuments({}),
      Product.find({ stock: { $lte: 5 } }).select('name slug stock category img price').sort({ stock: 1 }).limit(10),
      User.countDocuments({}),
      Inquiry.countDocuments({}),
      Inquiry.countDocuments({ status: { $in: ['Open', 'In Progress'] } }),
      Subscriber.countDocuments({}),
      Notification.countDocuments({ recipientType: 'admin', isRead: false }),
      Order.find({
        $or: [{ paymentMethod: { $ne: 'QR' } }, { paymentStatus: { $ne: 'PENDING' } }],
      })
        .sort({ createdAt: -1 })
        .limit(6),
      Inquiry.find({}).sort({ createdAt: -1 }).limit(6),
    ]);

    const statusCounts = {
      'In Production': 0,
      Packed: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };

    let totalRevenue = 0;
    let paidRevenue = 0;
    let pendingCodRevenue = 0;

    for (const o of orders) {
      if (statusCounts[o.status] !== undefined) statusCounts[o.status] += 1;
      if (o.status !== 'Cancelled') {
        totalRevenue += Number(o.total || 0);
        if (o.paymentStatus === 'PAID') paidRevenue += Number(o.total || 0);
        else if (o.paymentMethod === 'COD' && o.paymentStatus === 'PENDING') {
          pendingCodRevenue += Number(o.total || 0);
        }
      }
    }

    res.json({
      success: true,
      stats: {
        totalRevenue,
        paidRevenue,
        pendingCodRevenue,
        totalOrders: orders.length,
        activeOrders: statusCounts['In Production'] + statusCounts.Packed + statusCounts.Shipped,
        statusCounts,
        totalProducts,
        lowStockCount: lowStockProducts.length,
        lowStockProducts,
        totalUsers,
        totalInquiries,
        openInquiries,
        totalSubscribers,
        unreadNotifications,
        liveConnections: getLiveConnectionCounts(),
      },
      recentOrders,
      recentInquiries,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/orders
export const getAllOrders = async (req, res, next) => {
  try {
    const { status, paymentStatus, q } = req.query;
    const filter = {
      $and: [
        { $or: [{ paymentMethod: { $ne: 'QR' } }, { paymentStatus: { $ne: 'PENDING' } }] },
      ],
    };
    if (status && status !== 'all') filter.status = status;
    if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and.push({
        $or: [
          { orderId: regex },
          { userEmail: regex },
          { 'shipping.name': regex },
          { 'shipping.city': regex },
          { trackingId: regex },
          { transactionId: regex },
        ],
      });
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/orders/:id
export const updateOrder = async (req, res, next) => {
  try {
    const { status, paymentStatus, trackingId, adminNote } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const prevStatus = order.status;
    const prevPaymentStatus = order.paymentStatus;
    const prevTracking = order.trackingId;
    const prevNote = order.adminNote;

    if (status !== undefined) {
      const allowed = ['In Production', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
      if (!allowed.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid order status.' });
      }
      order.status = status;
    }

    if (paymentStatus !== undefined) {
      const allowedPay = ['PENDING', 'PAID', 'FAILED'];
      if (!allowedPay.includes(paymentStatus)) {
        return res.status(400).json({ success: false, message: 'Invalid payment status.' });
      }
      order.paymentStatus = paymentStatus;
    }

    if (trackingId !== undefined) order.trackingId = String(trackingId).trim().slice(0, 100);
    if (adminNote !== undefined) order.adminNote = String(adminNote).trim().slice(0, 400);

    await order.save();

    const statusChanged = order.status !== prevStatus;
    const paymentChanged = order.paymentStatus !== prevPaymentStatus;
    const trackingChanged = order.trackingId !== prevTracking && Boolean(order.trackingId);
    const noteChanged = order.adminNote !== prevNote && Boolean(order.adminNote);

    if (statusChanged || trackingChanged || noteChanged) {
      const parts = [`Order ${order.orderId} is now "${order.status}".`];
      if (order.trackingId) parts.push(`Tracking: ${order.trackingId}.`);
      if (order.adminNote) parts.push(`Note: ${order.adminNote}`);

      await notifyUser({
        userId: order.user,
        email: order.userEmail || order.shipping?.email,
        type: 'ORDER_STATUS',
        title: `Order ${order.orderId}: ${order.status}`,
        message: parts.join(' '),
        link: '/account?tab=orders',
        meta: { orderId: order.orderId, status: order.status, trackingId: order.trackingId },
        syncScope: 'orders',
      });

      sendOrderStatusEmail(order).catch(() => {});
    }

    if (paymentChanged && !statusChanged) {
      await notifyUser({
        userId: order.user,
        email: order.userEmail || order.shipping?.email,
        type: 'PAYMENT_STATUS',
        title: `Payment ${order.paymentStatus} — ${order.orderId}`,
        message: `Payment status for order ${order.orderId} has been updated to ${order.paymentStatus}.`,
        link: '/account?tab=orders',
        meta: { orderId: order.orderId, paymentStatus: order.paymentStatus },
        syncScope: 'orders',
      });
    } else if (paymentChanged) {
      // Ensure order list refreshes even if combined
      await notifyUser({
        userId: order.user,
        email: order.userEmail || order.shipping?.email,
        type: 'PAYMENT_STATUS',
        title: `Payment ${order.paymentStatus} — ${order.orderId}`,
        message: `Payment status for order ${order.orderId} is now ${order.paymentStatus}.`,
        link: '/account?tab=orders',
        meta: { orderId: order.orderId, paymentStatus: order.paymentStatus },
        syncScope: 'orders',
      });
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/products
export const getAllProductsAdmin = async (req, res, next) => {
  try {
    const { q, category, lowStock } = req.query;
    const filter = {};
    if (category && category !== 'all') {
      filter.$or = [{ category }, { filterCat: category }];
    }
    if (String(lowStock).toLowerCase() === 'true') {
      filter.stock = { $lte: 5 };
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [{ name: regex }, { slug: regex }, { category: regex }, { productType: regex }],
      });
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: products.length, products });
  } catch (error) {
    next(error);
  }
};

const toSlug = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const normalizeColors = (colors) => {
  if (!Array.isArray(colors)) return [];
  return colors
    .filter((c) => c && c.name && c.hex)
    .map((c) => ({ name: String(c.name).trim(), hex: String(c.hex).trim() }));
};

// POST /api/admin/products
export const createProduct = async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const category = String(body.category || '').trim();
    const productType = String(body.productType || '').trim();
    const img = String(body.img || '').trim();
    const price = Number(body.price);

    if (!name || !category || !productType || !img || Number.isNaN(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Name, category, product type, image URL, and valid price are required.',
      });
    }

    const slug = toSlug(body.slug || name);
    const product = await Product.create({
      slug,
      name,
      category,
      filterCat: String(body.filterCat || category).trim(),
      productType,
      sublabel: String(body.sublabel || '').trim().toLowerCase(),
      price,
      mrp: Number(body.mrp || 0),
      discount: String(body.discount || '').trim(),
      isNewArrival: Boolean(body.isNewArrival ?? body.isNew),
      featured: Boolean(body.featured),
      bestseller: Boolean(body.bestseller),
      customisable: Boolean(body.customisable),
      style: String(body.style || 'Editorial').trim(),
      spec: String(body.spec || '').trim(),
      sizes: Array.isArray(body.sizes) ? body.sizes.map((s) => String(s).trim()).filter(Boolean) : ['Standard'],
      img,
      colors: normalizeColors(body.colors),
      desc: String(body.desc || '').trim(),
      printSpec: String(body.printSpec || '').trim(),
      stock: Math.max(0, Math.floor(Number(body.stock ?? 25))),
    });

    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/products/:id
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const b = req.body || {};
    const fields = ['name', 'category', 'filterCat', 'productType', 'sublabel', 'discount', 'style', 'spec', 'img', 'desc', 'printSpec'];
    fields.forEach((f) => {
      if (b[f] !== undefined) product[f] = String(b[f]).trim();
    });

    if (b.slug !== undefined && String(b.slug).trim()) product.slug = toSlug(b.slug);
    if (b.price !== undefined) product.price = Math.max(0, Number(b.price));
    if (b.mrp !== undefined) product.mrp = Math.max(0, Number(b.mrp));
    if (b.stock !== undefined) product.stock = Math.max(0, Math.floor(Number(b.stock)));
    if (b.isNewArrival !== undefined || b.isNew !== undefined) {
      product.isNewArrival = Boolean(b.isNewArrival ?? b.isNew);
    }
    if (b.featured !== undefined) product.featured = Boolean(b.featured);
    if (b.bestseller !== undefined) product.bestseller = Boolean(b.bestseller);
    if (b.customisable !== undefined) product.customisable = Boolean(b.customisable);
    if (Array.isArray(b.sizes)) product.sizes = b.sizes.map((s) => String(s).trim()).filter(Boolean);
    if (Array.isArray(b.colors)) product.colors = normalizeColors(b.colors);

    await product.save();
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/products/:id
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    res.json({ success: true, message: 'Product deleted.' });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/inquiries
export const getAllInquiries = async (req, res, next) => {
  try {
    const { status, q } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ ticketId: regex }, { name: regex }, { email: regex }, { topic: regex }, { orderRef: regex }];
    }
    const inquiries = await Inquiry.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: inquiries.length, inquiries });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/inquiries/:id (reply and/or update status)
export const replyToInquiry = async (req, res, next) => {
  try {
    const { status, reply } = req.body || {};
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found.' });
    }

    const prevStatus = inquiry.status;
    if (status !== undefined) {
      const allowed = ['Open', 'In Progress', 'Resolved'];
      if (!allowed.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid inquiry status.' });
      }
      inquiry.status = status;
    }

    const replyText = String(reply || '').trim();
    if (replyText) {
      inquiry.replies.push({
        sender: 'admin',
        senderName: 'LE VOID Studio',
        message: replyText.slice(0, 2000),
      });
      if (inquiry.status === 'Open' && status === undefined) {
        inquiry.status = 'In Progress';
      }
    }

    await inquiry.save();

    if (replyText || inquiry.status !== prevStatus) {
      const notifMessage = replyText
        ? `Studio reply on ${inquiry.ticketId}: "${replyText.slice(0, 180)}"`
        : `Ticket ${inquiry.ticketId} status updated to "${inquiry.status}".`;

      await notifyUser({
        userId: inquiry.user,
        email: inquiry.email,
        type: 'INQUIRY_REPLY',
        title: `Update on ${inquiry.ticketId} (${inquiry.status})`,
        message: notifMessage,
        link: '/account?tab=inquiries',
        meta: { ticketId: inquiry.ticketId, status: inquiry.status },
        syncScope: 'inquiries',
      });

      if (replyText) {
        sendInquiryReplyEmail(inquiry, replyText).catch(() => {});
      }
    }

    res.json({ success: true, inquiry });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users
export const getAllUsers = async (_req, res, next) => {
  try {
    const [users, orderAgg] = await Promise.all([
      User.find({}).select('-passwordHash').sort({ createdAt: -1 }),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: { $toLower: '$userEmail' },
            orderCount: { $sum: 1 },
            totalSpent: { $sum: '$total' },
          },
        },
      ]),
    ]);

    const statsByEmail = new Map(orderAgg.map((row) => [row._id, row]));

    const enriched = users.map((u) => {
      const st = statsByEmail.get(u.email.toLowerCase()) || { orderCount: 0, totalSpent: 0 };
      return {
        ...u.toJSON(),
        orderCount: st.orderCount,
        totalSpent: st.totalSpent,
      };
    });

    res.json({ success: true, count: enriched.length, users: enriched });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/subscribers
export const getAllSubscribers = async (_req, res, next) => {
  try {
    const subscribers = await Subscriber.find({}).sort({ createdAt: -1 });
    res.json({ success: true, count: subscribers.length, subscribers });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/notifications
export const getAdminNotifications = async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(10, Number(req.query.limit || 50)));
    const unreadOnly = String(req.query.unreadOnly).toLowerCase() === 'true';
    const filter = { recipientType: 'admin', ...(unreadOnly ? { isRead: false } : {}) };

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(limit),
      Notification.countDocuments({ recipientType: 'admin', isRead: false }),
    ]);

    res.json({ success: true, unreadCount, notifications });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/notifications/stream (SSE)
export const streamAdminNotifications = (req, res) => {
  registerAdminStream(req, res);
};

// PUT /api/admin/notifications/:id/read
export const markAdminNotificationRead = async (req, res, next) => {
  try {
    const doc = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientType: 'admin' },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    if (!doc) return res.status(404).json({ success: false, message: 'Notification not found.' });
    const unreadCount = await Notification.countDocuments({ recipientType: 'admin', isRead: false });
    res.json({ success: true, notification: doc, unreadCount });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/notifications/read-all
export const markAllAdminNotificationsRead = async (_req, res, next) => {
  try {
    await Notification.updateMany(
      { recipientType: 'admin', isRead: false },
      { isRead: true, readAt: new Date() }
    );
    res.json({ success: true, unreadCount: 0 });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/notifications/:id
export const deleteAdminNotification = async (req, res, next) => {
  try {
    await Notification.deleteOne({ _id: req.params.id, recipientType: 'admin' });
    const unreadCount = await Notification.countDocuments({ recipientType: 'admin', isRead: false });
    res.json({ success: true, unreadCount });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/notifications/send (Direct message to one user or broadcast to all users)
export const sendUserNotification = async (req, res, next) => {
  try {
    const { target = 'all', userId, email, title, message, link = '/account?tab=notifications' } = req.body || {};

    if (!title || !String(title).trim() || !message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Title and message are required.' });
    }

    if (target === 'all') {
      const result = await notifyAllUsers({
        type: 'BROADCAST',
        title: String(title).trim(),
        message: String(message).trim(),
        link: String(link || '/shop').trim(),
      });
      return res.status(201).json({
        success: true,
        sentCount: result.count,
        message: `Broadcast sent to ${result.count} user(s).`,
      });
    }

    if (!userId && !email) {
      return res.status(400).json({ success: false, message: 'Select a target user or email.' });
    }

    const notif = await notifyUser({
      userId: userId || null,
      email: email || '',
      type: 'DIRECT_MESSAGE',
      title: String(title).trim(),
      message: String(message).trim(),
      link: String(link || '/account?tab=notifications').trim(),
    });

    if (!notif) {
      return res.status(404).json({ success: false, message: 'Target user not found.' });
    }

    return res.status(201).json({
      success: true,
      sentCount: 1,
      notification: notif,
      message: 'Notification sent to user.',
    });
  } catch (error) {
    next(error);
  }
};
