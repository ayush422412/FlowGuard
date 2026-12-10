import { getHealth } from '../services/health.service.js';

export async function healthController(request, reply, redis) {
  const health = await getHealth(redis);
  return reply.code(health.status === 'ok' ? 200 : 503).send(health);
}
