import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from './auth.validator.js';
import { authRateLimiter } from '../../middleware/rateLimiter.js';

export const authRouter = Router();

authRouter.post('/register', validateRequest(registerSchema), AuthController.register);
authRouter.post('/login', authRateLimiter, validateRequest(loginSchema), AuthController.login);
authRouter.post('/refresh', validateRequest(refreshSchema), AuthController.refresh);
authRouter.post('/logout', AuthController.logout);
authRouter.post('/forgot-password', authRateLimiter, validateRequest(forgotPasswordSchema), AuthController.forgotPassword);
authRouter.post('/reset-password', authRateLimiter, validateRequest(resetPasswordSchema), AuthController.resetPassword);
