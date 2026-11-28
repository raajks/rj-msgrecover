import { Router, Request, Response } from 'express';
import { healthRouter } from './health.js';
import { sendSuccess } from '../utils/response.js';

export const apiRouter = Router();

// Health check endpoint
apiRouter.use('/health', healthRouter);

// Module route placeholders (to be expanded in Phase 3)
apiRouter.get('/', (_req: Request, res: Response) => {
  sendSuccess(res, {
    api: 'RJ MsgRecover Core API',
    version: 'v1',
    documentation: '/docs',
    endpoints: {
      health: '/api/v1/health',
      auth: '/api/v1/auth',
      devices: '/api/v1/devices',
      messages: '/api/v1/messages',
      media: '/api/v1/media',
      sync: '/api/v1/sync',
      privacy: '/api/v1/privacy',
    },
  }, 'API root endpoint');
});
