import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendWelcomeEmail } from '../config/mailer.js';
import { notifyAdmin } from '../utils/notificationHub.js';

const signToken = (userId) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is missing.');
  }
  return jwt.sign({ id: userId }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

export const register = async (req, res, next) => {
  try {
    const { name, email, phone = '', password } = req.body;

    if (!name || !String(name).trim() || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(String(password), salt);

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      passwordHash,
      addresses: [],
      wishlist: [],
    });

    const token = signToken(user._id);

    // Fire-and-forget safe SMTP welcome email
    sendWelcomeEmail({ name: user.name, email: user.email }).catch(() => {});

    notifyAdmin({
      type: 'USER_REGISTERED',
      title: 'New User Registered',
      message: `${user.name} (${user.email}) created a studio account.`,
      link: 'users',
      meta: { userId: user._id, email: user.email },
      syncScope: 'users',
    }).catch(() => {});

    res.status(201).json({
      success: true,
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = signToken(user._id);

    res.json({
      success: true,
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
};

export const addAddress = async (req, res, next) => {
  try {
    const { label, name, phone, line, city, pin } = req.body;
    if (!label || !name || !phone || !line || !city || !pin) {
      return res.status(400).json({ success: false, message: 'All address fields are required.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.addresses.push({
      label: String(label).trim(),
      name: String(name).trim(),
      phone: String(phone).trim(),
      line: String(line).trim(),
      city: String(city).trim(),
      pin: String(pin).trim(),
    });

    await user.save();

    res.status(201).json({
      success: true,
      message: 'Address saved.',
      addresses: user.addresses,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};
