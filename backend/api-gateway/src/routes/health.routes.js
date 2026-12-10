import { healthController } from '../controllers/health.controller.js';

export async function registerHealthRoute(app, redis) {
  app.get('/health', (request, reply) => healthController(request, reply, redis));
}
