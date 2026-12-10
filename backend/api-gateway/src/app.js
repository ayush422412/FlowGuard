import Fastify from 'fastify';
import { logger } from './config/logger.js';
import { registerHealthRoute } from './routes/health.routes.js';

export async function createApp(redis) {
  const app = Fastify({ loggerInstance: logger });
  await registerHealthRoute(app, redis);
  return app;
}
