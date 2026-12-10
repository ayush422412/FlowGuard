import { databaseStatus } from '../config/database.js';
export function getHealth() {
  return { status: 'ok', service: 'control-plane', database: databaseStatus(), timestamp: new Date().toISOString() };
}
