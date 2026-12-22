import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipientType: {
      type: String,
      enum: ['admin', 'user'],
      required: true,
      index: true,
    },
    recipientUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    recipientEmail: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'ORDER_PLACED',
        'ORDER_STATUS',
        'PAYMENT_STATUS',
        'INQUIRY_NEW',
        'INQUIRY_REPLY',
        'USER_REGISTERED',
        'LOW_STOCK',
        'BROADCAST',
        'DIRECT_MESSAGE',
        'REVIEW_NEW',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 600 },
    link: { type: String, default: '', trim: true, maxlength: 200 },
    meta: { type: mongoose.Schema.Types.Mixed, default: null },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientType: 1, createdAt: -1 });
notificationSchema.index({ recipientUser: 1, createdAt: -1 });
notificationSchema.index({ recipientEmail: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
