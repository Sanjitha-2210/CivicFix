import { verifyAuthToken } from '../utils/tokenUtils.js';

/**
 * Verifies the Bearer JWT in the Authorization header and attaches
 * the authenticated identity (id, role) to req.user.
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please provide a valid Bearer token.',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token is missing.',
    });
  }

  try {
    const decoded = verifyAuthToken(token);
    if (!decoded?.sub || !decoded?.role) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token claims.',
      });
    }

    req.user = {
      id: decoded.sub,
      role: decoded.role,
    };

    return next();
  } catch (error) {
    if (error.statusCode === 500) {
      return next(error);
    }

    const message =
      error.name === 'TokenExpiredError'
        ? 'Session expired. Please log in again.'
        : 'Invalid authentication token.';

    return res.status(401).json({
      success: false,
      message,
    });
  }
}
