import dns from 'dns';
import mongoose from 'mongoose';

const READY_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Returns the current Mongoose connection state as a human-readable string.
 */
export function getDatabaseStatus() {
  return READY_STATE_MAP[mongoose.connection.readyState] || 'disconnected';
}

/**
 * Connects to MongoDB Atlas using the MONGO_URI environment variable.
 * Fails gracefully without crashing the API server so health checks
 * accurately reflect the live database connection state.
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
    serverSelectionTimeoutMS: 5000,
  };

  try {
    const conn = await mongoose.connect(mongoUri, connectOptions);
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    if (error.message?.includes('querySrv')) {
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        const conn = await mongoose.connect(mongoUri, connectOptions);
        console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
        return true;
      } catch (retryError) {
        console.error(`[DB] MongoDB connection error: ${retryError.message}`);
        return false;
      }
    }

    console.error(`[DB] MongoDB connection error: ${error.message}`);
    return false;
  }
}
