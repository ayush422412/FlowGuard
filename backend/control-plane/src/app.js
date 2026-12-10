import express from 'express';
import pinoHttp from 'pino-http';
import { logger } from './config/logger.js';
import healthRoutes from './routes/health.routes.js';
import createAuthRoutes from './routes/auth.routes.js';
import createProjectRoutes from './routes/project.routes.js';
import * as defaultAuthService from './services/auth.service.js';
import * as defaultProjectService from './services/project.service.js';
import { errorHandler, notFoundHandler } from './middlewares/index.js';

export function createApp({ authService = defaultAuthService, projectService = defaultProjectService } = {}) {
  const app = express();
  app.use(pinoHttp({ logger }));
  app.use(express.json({ limit: '32kb' }));
  app.use(healthRoutes);
  app.use('/api/auth', createAuthRoutes(authService));
  app.use('/api/projects', createProjectRoutes(projectService, authService.verifyAccessToken));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
