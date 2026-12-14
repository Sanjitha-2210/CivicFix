import { Server } from 'socket.io';
import User from '../models/User.js';
import { verifyAuthToken } from '../utils/tokenUtils.js';

let ioInstance = null;

function extractSocketToken(socket) {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.trim();
  }

  const header = socket.handshake.headers?.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }

  return '';
}

/**
 * Initializes Socket.IO on the shared HTTP server with strict JWT and
 * MongoDB user validation.
 */
export function initSocketServer(httpServer) {
  const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigin,
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = verifyAuthToken(token);
      if (!decoded?.sub || !decoded?.role) {
        return next(new Error('Invalid authentication token'));
      }

      const user = await User.findById(decoded.sub).select(
        '_id name role isActive'
      );
      if (!user) {
        return next(new Error('Authentication invalid: user not found'));
      }

      if (!user.isActive) {
        return next(new Error('Account is inactive'));
      }

      if (!['citizen', 'admin'].includes(user.role)) {
        return next(new Error('Unauthorized role'));
      }

      socket.user = {
        id: user._id.toString(),
        role: user.role,
        name: user.name,
      };

      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userRoom = `user:${socket.user.id}`;
    socket.join(userRoom);

    if (socket.user.role === 'admin') {
      socket.join('admins');
    }

    // Reject arbitrary room join attempts from clients
    socket.on('join', () => {
      socket.emit('error', {
        message: 'Joining arbitrary rooms is not permitted.',
      });
    });

    socket.on('disconnect', () => {
      // Socket.IO automatically cleans up room memberships on disconnect
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitToUser(userId, eventName, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(eventName, payload);
}

export function emitToAdmins(eventName, payload) {
  if (!ioInstance) return;
  ioInstance.to('admins').emit(eventName, payload);
}
