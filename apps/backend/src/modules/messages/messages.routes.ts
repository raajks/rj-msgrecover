import { Router } from 'express';
import { MessagesController } from './messages.controller.js';
import { authenticateUser } from '../../middleware/auth.js';
import { requireAuthorizedDevice } from '../../middleware/deviceAuth.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  syncBatchSchema,
  listMessagesQuerySchema,
  messageIdParamSchema,
} from './messages.validator.js';

export const messagesRouter = Router();

// All message routes require authenticated user
messagesRouter.use(authenticateUser);

// Sync batch requires active authorized device verification
messagesRouter.post(
  '/sync',
  requireAuthorizedDevice,
  validateRequest(syncBatchSchema),
  MessagesController.sync
);

messagesRouter.get('/', validateRequest(listMessagesQuerySchema), MessagesController.list);
messagesRouter.get('/stats', MessagesController.getStats);
messagesRouter.get('/:id', validateRequest(messageIdParamSchema), MessagesController.getById);
messagesRouter.delete('/:id', validateRequest(messageIdParamSchema), MessagesController.delete);
