import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { getRazorpayInstance, isRazorpayConfigured } from '../config/razorpay.js';
import { calculateOrderTotals, decrementProductStock, generateOrderId } from '../utils/pricing.js';
import { sendOrderConfirmationEmail } from '../config/mailer.js';
import { notifyAdmin, notifyUser } from '../utils/notificationHub.js';

export const createRazorpayOrder = async (req, res, next) => {
  try {
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Razorpay is not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env or use Cash on Delivery.',
      });
    }

    const { items, promoCode } = req.body;
    const totals = await calculateOrderTotals(items, promoCode);

    const razorpay = getRazorpayInstance();
    const amountPaise = Math.round(totals.total * 100);

    const rpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: generateOrderId(),
      notes: {
        promoCode: totals.promoCode || 'NONE',
        itemCount: String(totals.items.length),
      },
    });

    res.status(201).json({
      success: true,
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      summary: {
        subtotal: totals.subtotal,
        discount: totals.discount,
        shippingFee: totals.shippingFee,
        total: totals.total,
        promoCode: totals.promoCode,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(503).json({
        success: false,
        message: 'Razorpay secret is not configured on the server.',
      });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      items,
      promoCode,
      shipping,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing Razorpay payment verification parameters.',
      });
    }

    if (!shipping?.name || !shipping?.address || !shipping?.city || !shipping?.pin) {
      return res.status(400).json({
        success: false,
        message: 'Complete shipping details are required.',
      });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');
    const isValid =
      expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed.',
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
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'PAID',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      status: 'In Production',
    });

    await decrementProductStock(totals.items);

    sendOrderConfirmationEmail(order).catch(() => {});

    notifyAdmin({
      type: 'ORDER_PLACED',
      title: `New Paid Order ${order.orderId}`,
      message: `${order.shipping.name} paid ₹${order.total.toLocaleString('en-IN')} via Razorpay (${order.items.length} item${order.items.length === 1 ? '' : 's'}).`,
      link: 'orders',
      meta: { orderId: order.orderId, total: order.total, paymentMethod: 'RAZORPAY' },
      syncScope: 'orders',
    }).catch(() => {});

    if (order.user || order.userEmail) {
      notifyUser({
        userId: order.user,
        email: order.userEmail,
        type: 'ORDER_STATUS',
        title: `Payment Received: ${order.orderId}`,
        message: `Your Razorpay payment of ₹${order.total.toLocaleString('en-IN')} succeeded. Order ${order.orderId} is in production.`,
        link: '/account?tab=orders',
        meta: { orderId: order.orderId, status: order.status },
        syncScope: 'orders',
      }).catch(() => {});
    }

    // Low stock check
    Product.find({ _id: { $in: totals.items.map((i) => i.productId) }, stock: { $lte: 5 } })
      .select('name slug stock')
      .then((lowProducts) => {
        lowProducts.forEach((p) => {
          notifyAdmin({
            type: 'LOW_STOCK',
            title: `Low Stock: ${p.name}`,
            message: `${p.name} has only ${p.stock} unit(s) remaining in stock.`,
            link: 'products',
            meta: { productId: p._id, slug: p.slug, stock: p.stock },
            syncScope: 'products',
          }).catch(() => {});
        });
      })
      .catch(() => {});

    res.status(201).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};
