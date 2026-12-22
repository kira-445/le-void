import Notification from '../models/Notification.js';
import { registerUserStream } from '../utils/notificationHub.js';

const userNotificationFilter = (user) => ({
  recipientType: 'user',
  $or: [{ recipientUser: user._id }, { recipientEmail: user.email.toLowerCase() }],
});

export const getUserNotifications = async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(10, Number(req.query.limit || 40)));
    const baseFilter = userNotificationFilter(req.user);

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(baseFilter).sort({ createdAt: -1 }).limit(limit),
      Notification.countDocuments({ ...baseFilter, isRead: false }),
    ]);

    res.json({ success: true, unreadCount, notifications });
  } catch (error) {
    next(error);
  }
};

export const streamUserNotifications = (req, res) => {
  registerUserStream(req, res, req.user);
};

export const markUserNotificationRead = async (req, res, next) => {
  try {
    const baseFilter = userNotificationFilter(req.user);
    const doc = await Notification.findOneAndUpdate(
      { _id: req.params.id, ...baseFilter },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    if (!doc) return res.status(404).json({ success: false, message: 'Notification not found.' });
    const unreadCount = await Notification.countDocuments({ ...baseFilter, isRead: false });
    res.json({ success: true, notification: doc, unreadCount });
  } catch (error) {
    next(error);
  }
};

export const markAllUserNotificationsRead = async (req, res, next) => {
  try {
    const baseFilter = userNotificationFilter(req.user);
    await Notification.updateMany({ ...baseFilter, isRead: false }, { isRead: true, readAt: new Date() });
    res.json({ success: true, unreadCount: 0 });
  } catch (error) {
    next(error);
  }
};

export const deleteUserNotification = async (req, res, next) => {
  try {
    const baseFilter = userNotificationFilter(req.user);
    await Notification.deleteOne({ _id: req.params.id, ...baseFilter });
    const unreadCount = await Notification.countDocuments({ ...baseFilter, isRead: false });
    res.json({ success: true, unreadCount });
  } catch (error) {
    next(error);
  }
};
