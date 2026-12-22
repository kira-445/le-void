import Notification from '../models/Notification.js';
import User from '../models/User.js';

/**
 * In-memory Server-Sent Events (SSE) hub backed by MongoDB persistence (NO Redis).
 * Tracks connected admin streams and user streams (indexed by userId and normalized email).
 */
const adminClients = new Set();
const userClientsById = new Map(); // userId string -> Set<res>
const userClientsByEmail = new Map(); // lowercase email -> Set<res>

const writeSseEvent = (res, event, payload) => {
  try {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  } catch {
    // Broken pipe; cleanup happens on close listener
  }
};

const addToMapSet = (map, key, res) => {
  if (!key) return;
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(res);
};

const removeFromMapSet = (map, key, res) => {
  if (!key) return;
  const set = map.get(key);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) map.delete(key);
};

const initSseResponse = (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  writeSseEvent(res, 'connected', { ok: true, timestamp: new Date().toISOString() });

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  return () => clearInterval(heartbeat);
};

export const registerAdminStream = (req, res) => {
  const stopHeartbeat = initSseResponse(req, res);
  adminClients.add(res);

  req.on('close', () => {
    stopHeartbeat();
    adminClients.delete(res);
  });
};

export const registerUserStream = (req, res, user) => {
  const stopHeartbeat = initSseResponse(req, res);
  const userId = String(user._id);
  const userEmail = String(user.email || '').trim().toLowerCase();

  addToMapSet(userClientsById, userId, res);
  addToMapSet(userClientsByEmail, userEmail, res);

  req.on('close', () => {
    stopHeartbeat();
    removeFromMapSet(userClientsById, userId, res);
    removeFromMapSet(userClientsByEmail, userEmail, res);
  });
};

export const emitToAdmins = (event, payload) => {
  adminClients.forEach((res) => writeSseEvent(res, event, payload));
};

export const emitToUser = ({ userId, email }, event, payload) => {
  const targets = new Set();
  if (userId) {
    const byId = userClientsById.get(String(userId));
    if (byId) byId.forEach((res) => targets.add(res));
  }
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (normalizedEmail) {
    const byEmail = userClientsByEmail.get(normalizedEmail);
    if (byEmail) byEmail.forEach((res) => targets.add(res));
  }
  targets.forEach((res) => writeSseEvent(res, event, payload));
};

export const emitToAllUsers = (event, payload) => {
  const targets = new Set();
  userClientsById.forEach((set) => set.forEach((res) => targets.add(res)));
  userClientsByEmail.forEach((set) => set.forEach((res) => targets.add(res)));
  targets.forEach((res) => writeSseEvent(res, event, payload));
};

/**
 * Create a persistent notification for Admin and push instantaneously via SSE.
 */
export const notifyAdmin = async ({ type, title, message, link = '', meta = null, syncScope = '' }) => {
  try {
    const notification = await Notification.create({
      recipientType: 'admin',
      recipientUser: null,
      recipientEmail: '',
      type,
      title: String(title).slice(0, 140),
      message: String(message).slice(0, 600),
      link,
      meta,
    });

    emitToAdmins('notification', notification);
    if (syncScope) {
      emitToAdmins('sync', { scope: syncScope, timestamp: Date.now() });
    }
    return notification;
  } catch (err) {
    console.error('[NotificationHub] Failed to notify admin:', err.message);
    return null;
  }
};

/**
 * Create a persistent notification for a specific User (by userId and/or email) and push via SSE.
 */
export const notifyUser = async ({
  userId = null,
  email = '',
  type,
  title,
  message,
  link = '/account?tab=notifications',
  meta = null,
  syncScope = '',
}) => {
  try {
    let resolvedUserId = userId || null;
    let resolvedEmail = String(email || '').trim().toLowerCase();

    if (!resolvedUserId && resolvedEmail) {
      const matched = await User.findOne({ email: resolvedEmail }).select('_id email');
      if (matched) {
        resolvedUserId = matched._id;
        resolvedEmail = matched.email;
      }
    } else if (resolvedUserId && !resolvedEmail) {
      const matched = await User.findById(resolvedUserId).select('email');
      if (matched) resolvedEmail = matched.email;
    }

    if (!resolvedUserId && !resolvedEmail) {
      return null;
    }

    const notification = await Notification.create({
      recipientType: 'user',
      recipientUser: resolvedUserId,
      recipientEmail: resolvedEmail,
      type,
      title: String(title).slice(0, 140),
      message: String(message).slice(0, 600),
      link,
      meta,
    });

    emitToUser(
      { userId: resolvedUserId, email: resolvedEmail },
      'notification',
      notification
    );

    if (syncScope) {
      emitToUser(
        { userId: resolvedUserId, email: resolvedEmail },
        'sync',
        { scope: syncScope, timestamp: Date.now() }
      );
    }

    return notification;
  } catch (err) {
    console.error('[NotificationHub] Failed to notify user:', err.message);
    return null;
  }
};

/**
 * Broadcast a persistent notification to ALL registered users and push live via SSE.
 */
export const notifyAllUsers = async ({ type = 'BROADCAST', title, message, link = '/shop', meta = null }) => {
  const users = await User.find({}).select('_id email');
  if (users.length === 0) return { count: 0, notifications: [] };

  const docs = users.map((u) => ({
    recipientType: 'user',
    recipientUser: u._id,
    recipientEmail: u.email,
    type,
    title: String(title).slice(0, 140),
    message: String(message).slice(0, 600),
    link,
    meta,
  }));

  const created = await Notification.insertMany(docs);
  created.forEach((doc) => {
    emitToUser(
      { userId: doc.recipientUser, email: doc.recipientEmail },
      'notification',
      doc
    );
  });

  return { count: created.length, notifications: created };
};

export const getLiveConnectionCounts = () => ({
  admins: adminClients.size,
  users: userClientsById.size,
});
