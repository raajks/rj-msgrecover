import { Router } from 'express';
import { DeviceController } from './devices.controller.js';
import { authenticateUser } from '../../middleware/auth.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  registerDeviceSchema,
  authorizeDeviceSchema,
  revokeDeviceSchema,
} from './devices.validator.js';

export const devicesRouter = Router();

// All device routes require authenticated user
devicesRouter.use(authenticateUser);

devicesRouter.post('/register', validateRequest(registerDeviceSchema), DeviceController.register);
devicesRouter.get('/me', DeviceController.getMe);
devicesRouter.post('/authorize', validateRequest(authorizeDeviceSchema), DeviceController.authorize);
devicesRouter.post('/revoke', validateRequest(revokeDeviceSchema), DeviceController.revoke);
devicesRouter.post('/heartbeat', DeviceController.heartbeat);
