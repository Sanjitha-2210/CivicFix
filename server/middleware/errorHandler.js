import mongoose from 'mongoose';
import multer from 'multer';

/**
 * Handles requests to undefined routes with a 404 JSON response.
 */
export function notFoundHandler(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded image exceeds the 5 MB size limit.'
        : 'Invalid file upload request.';
    return res.status(400).json({
      success: false,
      message,
    });
  }

  const isMongooseValidationError =
    err instanceof mongoose.Error.ValidationError;
  const statusCode = isMongooseValidationError ? 400 : err.statusCode || 500;

  if (statusCode >= 500) {
    console.error(`[ERROR] ${err.stack || err.message}`);
  }

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? 'Internal Server Error'
        : isMongooseValidationError
          ? 'Request validation failed'
          : err.message || 'Request failed',
  });
}
