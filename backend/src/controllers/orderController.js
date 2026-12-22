import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { calculateOrderTotals, decrementProductStock, generateOrderId } from '../utils/pricing.js';
import { sendOrderConfirmationEmail } from '../config/mailer.js';
import { notifyAdmin, notifyUser } from '../utils/notificationHub.js';

const notifyLowStockIfNeeded = async (items = []) => {
  try {
    const productIds = items.map((i) => i.productId).filter(Boolean);
    const lowProducts = await Product.find({ _id: { $in: productIds }, stock: { $lte: 5 } }).select('name slug stock');
    for (const p of lowProducts) {
      await notifyAdmin({
        type: 'LOW_STOCK',
        title: `Low Stock: ${p.name}`,
        message: `${p.name} has only ${p.stock} unit(s) remaining in stock.`,
        link: 'products',
        meta: { productId: p._id, slug: p.slug, stock: p.stock },
        syncScope: 'products',
      });
    }
  } catch {
    // non-fatal
  }
};

export const createCodOrder = async (req, res, next) => {
  try {
    const { items, promoCode, shipping } = req.body;

    if (!shipping?.name || !shipping?.address || !shipping?.city || !shipping?.pin) {
      return res.status(400).json({
        success: false,
        message: 'Complete shipping details (name, address, city, PIN) are required.',
      });
    }

    const totals = await calculateOrderTotals(items, promoCode);
    const userEmail = String(shipping.email || req.user?.email || '').trim().toLowerCase();

    const order = await Order.create({
      orderId: generateOrderId(),
      user: req.user?._id || null,
      userEmail,
      items: totals.items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      shippingFee: totals.shippingFee,
      total: totals.total,
      promoCode: totals.promoCode,
      shipping: {
        name: String(shipping.name).trim(),
        phone: String(shipping.phone || '').trim(),
        email: userEmail,
        address: String(shipping.address).trim(),
        city: String(shipping.city).trim(),
        pin: String(shipping.pin).trim(),
      },
      paymentMethod: 'COD',
      paymentStatus: 'PENDING',
      status: 'In Production',
    });

    await decrementProductStock(totals.items);

    sendOrderConfirmationEmail(order).catch(() => {});

    notifyAdmin({
      type: 'ORDER_PLACED',
      title: `New COD Order ${order.orderId}`,
      message: `${order.shipping.name} placed a COD order totaling ₹${order.total.toLocaleString('en-IN')} (${order.items.length} item${order.items.length === 1 ? '' : 's'}).`,
      link: 'orders',
      meta: { orderId: order.orderId, total: order.total, paymentMethod: 'COD' },
      syncScope: 'orders',
    }).catch(() => {});

    if (order.user || order.userEmail) {
      notifyUser({
        userId: order.user,
        email: order.userEmail,
        type: 'ORDER_STATUS',
        title: `Order Confirmed: ${order.orderId}`,
        message: `Your COD order (${order.orderId}) for ₹${order.total.toLocaleString('en-IN')} is queued for production.`,
        link: '/account?tab=orders',
        meta: { orderId: order.orderId, status: order.status },
        syncScope: 'orders',
      }).catch(() => {});
    }

    notifyLowStockIfNeeded(totals.items).catch(() => {});

    res.status(201).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      $or: [{ user: req.user._id }, { userEmail: req.user.email }],
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    next(error);
  }
};
