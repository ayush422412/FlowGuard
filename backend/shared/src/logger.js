import pino from 'pino';

/** Create the structured logger shared by all server applications. */
export function createLogger(serviceName, level = process.env.LOG_LEVEL ?? 'info') {
  return pino({ name: serviceName, level, ...(process.env.NODE_ENV !== 'production' ? { transport: { target: 'pino-pretty', options: { colorize: true } } } : {}) });
}
