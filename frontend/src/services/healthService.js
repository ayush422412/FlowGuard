import { getJson } from '../api/client.js';

export function fetchControlPlaneHealth() {
  return getJson('/health');
}
