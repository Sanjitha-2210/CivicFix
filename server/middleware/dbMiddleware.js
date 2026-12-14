import mongoose from 'mongoose';

/**
 * Prevents Mongoose query buffering timeouts by failing fast with HTTP 503
 * when MongoDB is not currently connected.
 */
export function requireDatabase(_req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database connection is currently unavailable. Please try again shortly.',
    });
  }

  return next();
}
