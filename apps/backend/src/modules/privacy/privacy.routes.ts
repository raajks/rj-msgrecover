import { Router } from 'express';
import { PrivacyController } from './privacy.controller.js';
import { authenticateUser } from '../../middleware/auth.js';
import { requireAuthorizedDevice } from '../../middleware/deviceAuth.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { recordConsentSchema, deleteAccountSchema } from './privacy.validator.js';

export const privacyRouter = Router();

// All privacy endpoints require authenticated user
privacyRouter.use(authenticateUser);

privacyRouter.post(
  '/consent',
  requireAuthorizedDevice,
  validateRequest(recordConsentSchema),
  PrivacyController.recordConsent
);

privacyRouter.get('/consent/history', PrivacyController.getConsentHistory);
privacyRouter.get('/summary', PrivacyController.getSummary);
privacyRouter.get('/export', PrivacyController.exportData);
privacyRouter.delete(
  '/account',
  validateRequest(deleteAccountSchema),
  PrivacyController.deleteAccount
);
