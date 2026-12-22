import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { calculateOrderTotals, decrementProductStock, generateOrderId } from '../utils/pricing.js';
import { sendOrderConfirmationEmail } from '../config/mailer.js';
import { notifyAdmin, notifyUser } from '../utils/notificationHub.js';

const getCancelSecret = () => process.env.JWT_SECRET || 'levoid-demo-qr-cancel-key';

const signCancelToken = (orderId) =>
  crypto
    .createHmac('sha256', getCancelSecret())
    .update(`cancel:${orderId}`)
    .digest('hex');

const verifyCancelToken = (orderId, token) => {
  if (!orderId || !token) return false;
  const expected = Buffer.from(signCancelToken(orderId), 'utf8');
  const received = Buffer.from(String(token), 'utf8');
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
};

const generateDemoTransactionId = () => {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TXN-DEMO-${stamp}-${rand}`;
};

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

/**
 * POST /api/payments/initiate
 * Creates a PENDING demo QR order with authoritative server-side totals.
 * Stock deduction, confirmation email, and live alerts are deferred until payment is confirmed.
 */
export const initiateQrPayment = async (req, res, next) => {
  try {
    const { items, promoCode, shipping } = req.body || {};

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
      paymentMethod: 'QR',
      paymentStatus: 'PENDING',
      transactionId: '',
      paidAt: null,
      status: 'In Production',
    });

    const qrPayload = `DEMO-QR|ORDER:${order.orderId}|AMOUNT:${order.total}|CURRENCY:INR|MERCHANT:LE-VOID-STUDIO`;

    res.status(201).json({
      success: true,
      order,
      qrPayload,
      cancelToken: signCancelToken(order.orderId),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/confirm
 * Simulates a successful payment, generates a unique transaction ID,
 * updates paymentStatus to PAID, deducts stock, and dispatches email + SSE notifications.
 */
export const confirmQrPayment = async (req, res, next) => {
  try {
    const { orderId } = req.body || {};
    const cleanOrderId = String(orderId || '').trim();
    if (!cleanOrderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required to confirm payment.',
      });
    }

    const transactionId = generateDemoTransactionId();

    const order = await Order.findOneAndUpdate(
      { orderId: cleanOrderId, paymentMethod: 'QR', paymentStatus: 'PENDING' },
      {
        $set: {
          paymentStatus: 'PAID',
          transactionId,
          paidAt: new Date(),
        },
      },
      { new: true }
    );

    if (!order) {
      const existing = await Order.findOne({ orderId: cleanOrderId });
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Order not found. Please start checkout again.',
        });
      }
      if (existing.paymentStatus === 'PAID') {
        return res.json({
          success: true,
          message: 'Payment already confirmed.',
          transactionId: existing.transactionId,
          order: existing,
        });
      }
      return res.status(400).json({
        success: false,
        message: 'This order cannot be confirmed for QR payment.',
      });
    }

    await decrementProductStock(order.items);

    sendOrderConfirmationEmail(order).catch(() => {});

    notifyAdmin({
      type: 'ORDER_PLACED',
      title: `New Paid Order ${order.orderId}`,
      message: `${order.shipping.name} completed demo QR payment of ₹${order.total.toLocaleString('en-IN')} (${order.items.length} item${order.items.length === 1 ? '' : 's'}) · Ref: ${transactionId}.`,
      link: 'orders',
      meta: { orderId: order.orderId, total: order.total, paymentMethod: 'QR', transactionId },
      syncScope: 'orders',
    }).catch(() => {});

    if (order.user || order.userEmail) {
      notifyUser({
        userId: order.user,
        email: order.userEmail,
        type: 'ORDER_STATUS',
        title: `Payment Successful: ${order.orderId}`,
        message: `Demo QR payment of ₹${order.total.toLocaleString('en-IN')} confirmed (Txn: ${transactionId}). Your order is now in production.`,
        link: '/account?tab=orders',
        meta: { orderId: order.orderId, status: order.status, transactionId },
        syncScope: 'orders',
      }).catch(() => {});
    }

    notifyLowStockIfNeeded(order.items).catch(() => {});

    res.json({
      success: true,
      message: 'Payment confirmed successfully.',
      transactionId,
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/payments/pending/:orderId
 * Cleans up an unpaid demo QR order if the customer closes/cancels the modal.
 */
export const cancelPendingQrPayment = async (req, res, next) => {
  try {
    const orderId = String(req.params.orderId || '').trim();
    const cancelToken = req.headers['x-cancel-token'] || req.query.token;

    if (!verifyCancelToken(orderId, cancelToken)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid cancellation token.',
      });
    }

    await Order.deleteOne({ orderId, paymentMethod: 'QR', paymentStatus: 'PENDING' });
    res.json({ success: true, message: 'Pending order cancelled.' });
  } catch (error) {
    next(error);
  }
};
