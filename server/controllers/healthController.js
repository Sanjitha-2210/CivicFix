import { getDatabaseStatus } from '../config/db.js';

/**
 * GET /api/health
 * Returns API operational status and live MongoDB connection state.
 */
export function getHealthStatus(_req, res) {
  res.status(200).json({
    success: true,
    message: 'CivicFix API is running',
    database: getDatabaseStatus(),
  });
}
