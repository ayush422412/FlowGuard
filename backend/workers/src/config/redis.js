import Redis from 'ioredis';
export function createRedisConnection(url) {
  return new Redis(url, { maxRetriesPerRequest: null });
}
