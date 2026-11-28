import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';

export class AuthController {
  static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, email, password } = req.body;
      const data = await AuthService.register(name, email, password);
      sendSuccess(res, data, 'User registration successful', 201);
    } catch (error: any) {
      if (error.statusCode) {
        sendError(res, error.code, error.message, error.statusCode);
        return;
      }
      next(error);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const data = await AuthService.login(email, password);
      sendSuccess(res, data, 'Authentication successful', 200);
    } catch (error: any) {
      if (error.statusCode) {
        sendError(res, error.code, error.message, error.statusCode);
        return;
      }
      next(error);
    }
  }

  static async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;
      const data = await AuthService.refresh(refreshToken);
      sendSuccess(res, data, 'Token refresh successful', 200);
    } catch (error: any) {
      if (error.statusCode) {
        sendError(res, error.code, error.message, error.statusCode);
        return;
      }
      next(error);
    }
  }

  static async logout(_req: Request, res: Response): Promise<void> {
    // Stateless token invalidation acknowledgment
    sendSuccess(res, { loggedOut: true }, 'Session logged out successfully', 200);
  }

  static async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body;
      const data = await AuthService.forgotPassword(email);
      sendSuccess(res, data, data.message, 200);
    } catch (error) {
      next(error);
    }
  }

  static async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, newPassword } = req.body;
      const data = await AuthService.resetPassword(token, newPassword);
      sendSuccess(res, data, data.message, 200);
    } catch (error: any) {
      if (error.statusCode) {
        sendError(res, error.code, error.message, error.statusCode);
        return;
      }
      next(error);
    }
  }
}
