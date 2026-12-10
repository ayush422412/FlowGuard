import express from 'express';
import pinoHttp from 'pino-http';
import { logger } from './config/logger.js';
import healthRoutes from './routes/health.routes.js';
import { errorHandler, notFoundHandler } from './middlewares/index.js';

export function createApp() {
  const app = express();
  app.use(pinoHttp({ logger }));
  app.use(express.json());
  app.use(healthRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
