import mongoose from 'mongoose';
import { ENV } from './env.js';
import { logger } from '../utils/logger.js';

let isConnected = false;

export async function connectDatabase(): Promise<typeof mongoose | null> {
  if (isConnected) {
    return mongoose;
  }

  try {
    mongoose.set('strictQuery', true);
    
    // Add event listeners for connection status
    mongoose.connection.on('connected', () => {
      isConnected = true;
      logger.info('MongoDB connection established successfully');
    });

    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', { error: err.message });
      isConnected = false;
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
      isConnected = false;
    });

    const conn = await mongoose.connect(ENV.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      autoIndex: ENV.NODE_ENV !== 'production',
    });

    isConnected = true;
    return conn;
  } catch (error: any) {
    logger.error('Failed to connect to MongoDB Atlas / Local MongoDB', {
      error: error.message,
      uriHint: ENV.MONGODB_URI.split('@')[1] ? `...@${ENV.MONGODB_URI.split('@')[1]}` : 'local',
    });
    // In development mode, allow the app to initialize even if MongoDB is not immediately running
    if (ENV.NODE_ENV === 'production') {
      throw error;
    }
    return null;
  }
}

export function isDatabaseConnected(): boolean {
  return isConnected && mongoose.connection.readyState === 1;
}

export async function disconnectDatabase(): Promise<void> {
  if (isConnected) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('MongoDB disconnected cleanly');
  }
}
