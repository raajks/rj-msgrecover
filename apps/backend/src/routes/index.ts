import { Router, Request, Response } from 'express';
import { healthRouter } from './health.js';
import { authRouter } from '../modules/auth/auth.routes.js';
import { devicesRouter } from '../modules/devices/devices.routes.js';
import { messagesRouter } from '../modules/messages/messages.routes.js';
import { mediaRouter } from '../modules/media/media.routes.js';
import { syncRouter } from '../modules/sync/sync.routes.js';
import { privacyRouter } from '../modules/privacy/privacy.routes.js';
import { sendSuccess } from '../utils/response.js';

export const apiRouter = Router();

// Health check endpoint
apiRouter.use('/health', healthRouter);

// Core Modules
apiRouter.use('/auth', authRouter);
apiRouter.use('/devices', devicesRouter);
apiRouter.use('/messages', messagesRouter);
apiRouter.use('/media', mediaRouter);
apiRouter.use('/sync', syncRouter);
apiRouter.use('/privacy', privacyRouter);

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
      messages: {
        sync: 'POST /api/v1/messages/sync',
        list: 'GET /api/v1/messages',
        stats: 'GET /api/v1/messages/stats',
        getById: 'GET /api/v1/messages/:id',
        delete: 'DELETE /api/v1/messages/:id',
      },
      media: {
        uploadSignature: 'POST /api/v1/media/upload-signature',
        complete: 'POST /api/v1/media/complete',
        list: 'GET /api/v1/media',
        getById: 'GET /api/v1/media/:id',
        accessUrl: 'GET /api/v1/media/:id/access',
        delete: 'DELETE /api/v1/media/:id',
      },
      sync: {
        status: 'GET /api/v1/sync/status',
        log: 'POST /api/v1/sync/log',
        logs: 'GET /api/v1/sync/logs',
      },
      privacy: {
        consent: 'POST /api/v1/privacy/consent',
        consentHistory: 'GET /api/v1/privacy/consent/history',
        summary: 'GET /api/v1/privacy/summary',
        export: 'GET /api/v1/privacy/export',
        deleteAccount: 'DELETE /api/v1/privacy/account',
      },
    },
  }, 'API root endpoint');
});
