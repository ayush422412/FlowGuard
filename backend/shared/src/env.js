import 'dotenv/config';

const validLogLevels = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'];

function readPort(values, name, defaultValue) {
  const port = Number(values[name] ?? defaultValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`${name} must be a valid port between 1 and 65535`);
  return port;
}

function readUrl(values, name, defaultValue, protocols) {
  const value = values[name] ?? defaultValue;
  try {
    const parsed = new URL(value);
    if (!protocols.includes(parsed.protocol)) throw new Error();
  } catch {
    throw new Error(`${name} must be a valid URL using ${protocols.join(' or ')}`);
  }
  return value;
}

export function parseEnvironment(values = process.env) {
  const nodeEnv = values.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error('NODE_ENV must be development, test, or production');
  }
  const logLevel = values.LOG_LEVEL ?? 'info';
  if (!validLogLevels.includes(logLevel)) throw new Error(`LOG_LEVEL must be one of: ${validLogLevels.join(', ')}`);

  try {
    return {
      NODE_ENV: nodeEnv,
      LOG_LEVEL: logLevel,
      CONTROL_PLANE_PORT: readPort(values, 'CONTROL_PLANE_PORT', 3001),
      GATEWAY_PORT: readPort(values, 'GATEWAY_PORT', 3000),
      MONGODB_URI: readUrl(values, 'MONGODB_URI', 'mongodb://localhost:27017/flowguard', ['mongodb:', 'mongodb+srv:']),
      REDIS_URL: readUrl(values, 'REDIS_URL', 'redis://localhost:6379', ['redis:', 'rediss:']),
      VITE_CONTROL_PLANE_URL: readUrl(values, 'VITE_CONTROL_PLANE_URL', 'http://localhost:3001', ['http:', 'https:'])
    };
  } catch (error) {
    throw new Error(`Invalid environment configuration: ${error.message}`);
  }
}

export const env = parseEnvironment();
