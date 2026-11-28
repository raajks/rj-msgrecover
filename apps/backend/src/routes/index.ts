import { Router, Request, Response } from 'express';
import { healthRouter } from './health.js';
import { authRouter } from '../modules/auth/auth.routes.js';
import { devicesRouter } from '../modules/devices/devices.routes.js';
import { sendSuccess } from '../utils/response.js';

export const apiRouter = Router();

// Health check endpoint
apiRouter.use('/health', healthRouter);

// Core Modules
apiRouter.use('/auth', authRouter);
apiRouter.use('/devices', devicesRouter);

// API Documentation / root directory
apiRouter.get('/', (_req: Request, res: Response) => {
  sendSuccess(res, {
    api: 'RJ MsgRecover Core API',
    version: 'v1',
    documentation: '/docs',
    endpoints: {
      health: '/api/v1/health',
      auth: {
        register: 'POST /api/v1/auth/register',
        login: 'POST /api/v1/auth/login',
        refresh: 'POST /api/v1/auth/refresh',
        logout: 'POST /api/v1/auth/logout',
        forgotPassword: 'POST /api/v1/auth/forgot-password',
        resetPassword: 'POST /api/v1/auth/reset-password',
      },
      devices: {
        register: 'POST /api/v1/devices/register',
        me: 'GET /api/v1/devices/me',
        authorize: 'POST /api/v1/devices/authorize',
        revoke: 'POST /api/v1/devices/revoke',
        heartbeat: 'POST /api/v1/devices/heartbeat',
      },
      messages: '/api/v1/messages',
      media: '/api/v1/media',
      sync: '/api/v1/sync',
      privacy: '/api/v1/privacy',
    },
  }, 'API root endpoint');
});
