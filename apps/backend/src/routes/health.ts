import { Router, Request, Response } from 'express';
import { isDatabaseConnected } from '../config/database.js';
import { sendSuccess } from '../utils/response.js';
import { ENV } from '../config/env.js';

export const healthRouter = Router();

healthRouter.get('/', (_req: Request, res: Response) => {
  const dbConnected = isDatabaseConnected();
  
  const healthData = {
    status: dbConnected ? 'healthy' : 'degraded',
    service: 'rj-msgrecover-backend',
    version: '1.0.0',
    environment: ENV.NODE_ENV,
    database: {
      connected: dbConnected,
      engine: 'MongoDB',
    },
    uptimeSeconds: Math.floor(process.uptime()),
    memoryUsageMB: {
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    },
    timestamp: new Date().toISOString(),
  };

  sendSuccess(res, healthData, 'System health status');
});
