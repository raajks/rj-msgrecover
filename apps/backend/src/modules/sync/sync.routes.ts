import { Router } from 'express';
import { SyncController } from './sync.controller.js';
import { authenticateUser } from '../../middleware/auth.js';
import { requireAuthorizedDevice } from '../../middleware/deviceAuth.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { logSyncBatchSchema, syncLogsQuerySchema } from './sync.validator.js';

export const syncRouter = Router();

// All sync endpoints require authenticated user
syncRouter.use(authenticateUser);

syncRouter.get('/status', SyncController.getStatus);
syncRouter.post(
  '/log',
  requireAuthorizedDevice,
  validateRequest(logSyncBatchSchema),
  SyncController.logBatch
);
syncRouter.get('/logs', validateRequest(syncLogsQuerySchema), SyncController.getLogs);
