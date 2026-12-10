import { getHealth } from '../services/health.service.js';
export function healthController(request, response) {
  const health = getHealth();
  response.status(health.database === 'connected' ? 200 : 503).json(health);
}
