import dns from 'dns';
import mongoose from 'mongoose';

const READY_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const RECONNECT_INTERVAL_MS = 10000;
let reconnectTimer = null;
let disconnectListenerAttached = false;

/**
 * Returns the current Mongoose connection state as a human-readable string.
 */
export function getDatabaseStatus() {
  return READY_STATE_MAP[mongoose.connection.readyState] || 'disconnected';
}

function scheduleReconnect() {
  if (reconnectTimer) return;

  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    if (mongoose.connection.readyState === 0) {
      await connectDB();
    }
  }, RECONNECT_INTERVAL_MS);

  if (typeof reconnectTimer.unref === 'function') {
    reconnectTimer.unref();
  }
}

/**
 * Connects to MongoDB Atlas using the MONGO_URI environment variable.
 * Fails gracefully without crashing the API server and schedules automatic
 * background retries if the initial connection fails.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri || mongoUri === 'your_mongodb_connection_string') {
    console.warn(
      '[DB] MONGO_URI is not configured. Running without a database connection.'
    );
    return false;
  }

  const connectOptions = {
    serverSelectionTimeoutMS: 8000,
  };

  if (!disconnectListenerAttached) {
    disconnectListenerAttached = true;
    mongoose.connection.on('disconnected', () => {
      console.warn('[DB] MongoDB disconnected. Scheduling reconnect...');
      scheduleReconnect();
    });
  }

  try {
    const conn = await mongoose.connect(mongoUri, connectOptions);
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    if (error.message?.includes('querySrv')) {
      if (!disconnectListenerAttached) {
    disconnectListenerAttached = true;
    mongoose.connection.on('disconnected', () => {
      console.warn('[DB] MongoDB disconnected. Scheduling reconnect...');
      scheduleReconnect();
    });
  }

  try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        const conn = await mongoose.connect(mongoUri, connectOptions);
        console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
        return true;
      } catch (retryError) {
        console.error(`[DB] MongoDB connection error: ${retryError.message}`);
        scheduleReconnect();
        return false;
      }
    }

    console.error(`[DB] MongoDB connection error: ${error.message}`);
    scheduleReconnect();
    return false;
  }
}
