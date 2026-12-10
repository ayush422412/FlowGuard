import { z } from 'zod';

export const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  CONTROL_PLANE_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  GATEWAY_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z.string().url().default('mongodb://localhost:27017/flowguard'),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),
  VITE_CONTROL_PLANE_URL: z.string().url().default('http://localhost:3001')
});

export function parseEnvironment(values = process.env) {
  const result = environmentSchema.safeParse(values);
  if (!result.success) {
    const details = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return result.data;
}
