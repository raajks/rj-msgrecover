import { Router } from 'express';
import { MediaController } from './media.controller.js';
import { authenticateUser } from '../../middleware/auth.js';
import { requireAuthorizedDevice } from '../../middleware/deviceAuth.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  requestUploadSignatureSchema,
  completeUploadSchema,
  listMediaQuerySchema,
  mediaIdParamSchema,
} from './media.validator.js';

export const mediaRouter = Router();

// All media endpoints require authenticated user
mediaRouter.use(authenticateUser);

// Upload signature and completion require active authorized device
mediaRouter.post(
  '/upload-signature',
  requireAuthorizedDevice,
  validateRequest(requestUploadSignatureSchema),
  MediaController.requestUploadSignature
);

mediaRouter.post(
  '/complete',
  requireAuthorizedDevice,
  validateRequest(completeUploadSchema),
  MediaController.completeUpload
);

mediaRouter.get('/', validateRequest(listMediaQuerySchema), MediaController.list);
mediaRouter.get('/:id', validateRequest(mediaIdParamSchema), MediaController.getById);
mediaRouter.get('/:id/access', validateRequest(mediaIdParamSchema), MediaController.getAccessUrl);
mediaRouter.delete('/:id', validateRequest(mediaIdParamSchema), MediaController.delete);
