import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { testConnection } from './config/database.js';
import productsRoutes from './modules/products/products.routes.js';
import { errorHandler } from './middleware/error-handler.js';

const app = express();

// Middleware
app.use(cors({
  origin: config.clientUrl,
  credentials: true
}));
app.use(express.json());

// Health check endpoint with database status
app.get('/api/health', async (req, res) => {
  const dbHealth = await testConnection();

  const isHealthy = dbHealth.connected;
  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy
      ? 'Inventory Management API is healthy'
      : 'Inventory Management API is running but database is disconnected',
    data: {
      status: isHealthy ? 'healthy' : 'degraded',
      database: isHealthy ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString()
    }
  });
});

// Mount Routes
app.use('/api/products', productsRoutes);

// Fallback 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND'
  });
});

// Centralized error handler
app.use(errorHandler);

export default app;
