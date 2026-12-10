import mongoose from 'mongoose';
import { logger } from './logger.js';

export async function connectDatabase(uri) {
  mongoose.connection.on('error', (error) => logger.error({ err: error }, 'MongoDB connection error'));
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  logger.info('Connected to MongoDB');
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

export function databaseStatus() {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}
