import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';

import connectDB from './src/config/db.js';
import { configureCloudinary } from './src/config/cloudinary.js';
import { generalApiLimiter } from './src/middleware/rateLimiter.js';
import { notFound, errorHandler } from './src/middleware/errorMiddleware.js';
import { seedDatabase } from './src/seed/seedData.js';

import productRoutes from './src/routes/productRoutes.js';
import authRoutes from './src/routes/authRoutes.js';
import orderRoutes from './src/routes/orderRoutes.js';
import paymentRoutes from './src/routes/paymentRoutes.js';
import uploadRoutes from './src/routes/uploadRoutes.js';
import contactRoutes from './src/routes/contactRoutes.js';
import adminRoutes from './src/routes/adminRoutes.js';
import notificationRoutes from './src/routes/notificationRoutes.js';

const app = express();

// Trust proxy for accurate client IP detection in rate limiting behind reverse proxies
app.set('trust proxy', 1);

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const normalizeOrigin = (url) => String(url || '').trim().replace(/\/+$/, '');

const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const isDevLocalOrigin = (origin) =>
  process.env.NODE_ENV !== 'production' &&
  /^http:\/\/(localhost|127\.0\.0\.1):(517\d|4173|3000)$/.test(origin);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const clean = normalizeOrigin(origin);
      if (configuredOrigins.includes(clean) || isDevLocalOrigin(clean)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// General in-memory API rate limiter (NO Redis): 100 req / 15 min / IP
app.use('/api', generalApiLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const dbStatus = dbStates[mongoose.connection.readyState] || 'unknown';
  res.json({
    success: true,
    service: 'LE VOID Print Studio API',
    status: 'ok',
    database: dbStatus,
    rateLimiter: 'in-memory',
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api', contactRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// Error handlers
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT || 5000);

const startServer = async () => {
  configureCloudinary();

  try {
    await connectDB();
    await seedDatabase();
  } catch (err) {
    console.warn(`[Server] Starting without active MongoDB connection: ${err.message}`);
    console.warn('[Server] Check MONGO_URI in backend/.env and ensure MongoDB is running.');
  }

  app.listen(PORT, () => {
    console.log(`[Server] LE VOID Print Studio API running on http://localhost:${PORT}`);
  });
};

startServer();
