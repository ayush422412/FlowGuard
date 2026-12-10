import Redis from 'ioredis';

export function createRedisConnection(url, options = {}) {
  return new Redis(url, { maxRetriesPerRequest: null, ...options });
}
