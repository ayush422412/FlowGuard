import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { createRedisConnection } from './config/redis.js';
import { createApp } from './app.js';

const redis = createRedisConnection(env.REDIS_URL);
let app;
try {
  await redis.connect();
  app = await createApp(redis);
  await app.listen({ port: env.GATEWAY_PORT, host: '0.0.0.0' });
  logger.info({ port: env.GATEWAY_PORT }, 'Gateway listening');
} catch (error) {
  logger.fatal({ err: error }, 'Gateway startup failed');
  await redis.quit().catch(() => {});
  process.exit(1);
}

let shuttingDown = false;
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down gateway');
  await app.close();
  await redis.quit();
  process.exit(0);
});
