import { parseEnvironment } from '../backend/shared/src/env.js';
try {
  parseEnvironment({ ...process.env, CONTROL_PLANE_PORT: 'not-a-port' });
  console.error('Expected invalid environment configuration to fail.');
  process.exit(1);
} catch (error) {
  if (!error.message.startsWith('Invalid environment configuration:')) throw error;
  console.log(error.message);
}
