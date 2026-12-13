import express from 'express';
import cors from 'cors';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import healthRoutes from './routes/healthRoutes.js';

const app = express();

// Configure CORS with environment-based frontend origin
const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);

// Parse incoming JSON payloads
app.use(express.json());

// Log incoming HTTP requests
app.use(requestLogger);

// API Routes
app.use('/api', healthRoutes);

// 404 & Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
