export async function getHealth(redis) {
  let redisStatus = 'disconnected';
  try {
    await redis.ping();
    redisStatus = 'connected';
  } catch {}
  return { status: redisStatus === 'connected' ? 'ok' : 'degraded', service: 'gateway', redis: redisStatus, timestamp: new Date().toISOString() };
}
