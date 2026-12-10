import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEnvironment } from '../backend/validation/src/index.js';
import { createApp } from '../backend/control-plane/src/app.js';
import { createApp as createGatewayApp } from '../backend/api-gateway/src/app.js';

test('environment defaults parse and invalid ports fail clearly', () => {
  assert.equal(parseEnvironment({}).CONTROL_PLANE_PORT, 3001);
  assert.throws(() => parseEnvironment({ CONTROL_PLANE_PORT: 'bad' }), /Invalid environment configuration: CONTROL_PLANE_PORT/);
});

test('control plane exposes health and not found routes', async () => {
  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();
  try {
    const health = await fetch(`http://127.0.0.1:${address.port}/health`);
    assert.equal(health.status, 503);
    assert.equal((await health.json()).service, 'control-plane');
    const missing = await fetch(`http://127.0.0.1:${address.port}/not-a-route`);
    assert.equal(missing.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('gateway health reports Redis connection state', async () => {
  const fakeRedis = { ping: async () => 'PONG' };
  const app = await createGatewayApp(fakeRedis);
  await app.listen({ port: 0, host: '127.0.0.1' });
  try {
    const response = await app.inject({ method: 'GET', url: '/health' });
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().redis, 'connected');
  } finally {
    await app.close();
  }
});
