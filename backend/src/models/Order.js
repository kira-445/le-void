import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    slug: { type: String, default: '' },
    name: { type: String, required: true },
    img: { type: String, default: '' },
    color: { type: String, default: '' },
    size: { type: String, default: '' },
    qty: { type: Number, required: true, min: 1 },
    basePrice: { type: Number, required: true, min: 0 },
    customAddOn: { type: Number, default: 0, min: 0 },
    price: { type: Number, required: true, min: 0 },
    customText: { type: String, default: '' },
    customArtUrl: { type: String, default: '' },
    customMeta: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    userEmail: { type: String, default: '', lowercase: true, trim: true },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    promoCode: { type: String, default: '' },
    shipping: {
      name: { type: String, required: true },
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
      address: { type: String, required: true },
      city: { type: String, required: true },
      pin: { type: String, required: true },
    },
    paymentMethod: {
      type: String,
      enum: ['RAZORPAY', 'COD'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED'],
      default: 'PENDING',
    },
    razorpayOrderId: { type: String, default: '' },
    razorpayPaymentId: { type: String, default: '' },
    status: {
      type: String,
      enum: ['In Production', 'Packed', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'In Production',
    },
    trackingId: { type: String, default: '', trim: true, maxlength: 100 },
    adminNote: { type: String, default: '', trim: true, maxlength: 400 },
  },
  { timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);

export default Order;
