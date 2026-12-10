import Redis from 'ioredis';
import { logger } from './logger.js';

export function createRedisConnection(url) {
  const redis = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 1, enableOfflineQueue: false });
  redis.on('error', (error) => logger.error({ err: error }, 'Redis connection error'));
  return redis;
}
