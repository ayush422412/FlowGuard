import { Worker } from 'bullmq';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { createRedisConnection } from './config/redis.js';

const connection = createRedisConnection(env.REDIS_URL, { lazyConnect: false, maxRetriesPerRequest: null });
const worker = new Worker('flowguard-foundation', async (job) => {
  logger.info({ jobId: job.id, jobName: job.name }, 'Received foundation placeholder job');
  return { accepted: true };
}, { connection });
worker.on('failed', (job, error) => logger.error({ jobId: job?.id, err: error }, 'Job failed'));
worker.on('error', (error) => logger.error({ err: error }, 'Worker error'));
logger.info('Background worker ready; no product jobs are registered in Phase 1');

let closing = false;
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => {
  if (closing) return;
  closing = true;
  logger.info({ signal }, 'Shutting down worker');
  await worker.close();
  await connection.quit();
  process.exit(0);
});
