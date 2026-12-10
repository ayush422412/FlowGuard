import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';
import { getAuthConfig } from './config/auth.js';

let server;
let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down control plane');
  if (server) await new Promise((resolve) => server.close(resolve));
  await disconnectDatabase();
}

try {
  getAuthConfig();
  await connectDatabase(env.MONGODB_URI);
  server = createApp().listen(env.CONTROL_PLANE_PORT, () => logger.info({ port: env.CONTROL_PLANE_PORT }, 'Control plane listening'));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => shutdown(signal).then(() => process.exit(0)).catch((error) => { logger.error({ err: error }, 'Shutdown failed'); process.exit(1); }));
} catch (error) {
  logger.fatal({ err: error }, 'Control plane startup failed');
  await disconnectDatabase().catch(() => {});
  process.exit(1);
}
