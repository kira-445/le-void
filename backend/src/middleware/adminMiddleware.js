import jwt from 'jsonwebtoken';
import { getAdminConfig, safeEqual, sha256Hex } from '../config/adminConfig.js';

export const protectAdmin = (req, res, next) => {
  try {
    const cfg = getAdminConfig();
    if (!cfg.configured) {
      return res.status(503).json({
        success: false,
        message: 'Admin credentials are not configured in environment.',
      });
    }

    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Admin authorization token missing.' });
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured in environment');
    }

    const decoded = jwt.verify(token, secret);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin privileges required.' });
    }

    // Bind admin session token to current env values so rotating .env invalidates active sessions
    const expectedPathHash = sha256Hex(cfg.path);
    const expectedUserHash = sha256Hex(cfg.username);
    if (
      !safeEqual(decoded.pathHash || '', expectedPathHash) ||
      !safeEqual(decoded.userHash || '', expectedUserHash)
    ) {
      return res.status(401).json({ success: false, message: 'Admin session invalidated. Please sign in again.' });
    }

    req.admin = {
      username: cfg.username,
      role: 'admin',
    };
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Admin session expired or invalid.' });
  }
};
