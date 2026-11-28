import { Request, Response, NextFunction } from 'express';
import { DeviceService } from './devices.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';

export class DeviceController {
  static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const device = await DeviceService.registerDevice(userId, req.body);
      sendSuccess(res, device, 'Device registered successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const device = await DeviceService.getMyAuthorizedDevice(userId);
      sendSuccess(res, device, 'Active device fetched successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  static async authorize(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const { deviceId } = req.body;
      const device = await DeviceService.authorizeDevice(userId, deviceId);
      sendSuccess(res, device, 'Device authorized successfully', 200);
    } catch (error: any) {
      if (error.statusCode) {
        sendError(res, error.code, error.message, error.statusCode);
        return;
      }
      next(error);
    }
  }

  static async revoke(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const { deviceId } = req.body;
      const device = await DeviceService.revokeDevice(userId, deviceId);
      sendSuccess(res, device, 'Device revoked successfully', 200);
    } catch (error: any) {
      if (error.statusCode) {
        sendError(res, error.code, error.message, error.statusCode);
        return;
      }
      next(error);
    }
  }

  static async heartbeat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const deviceId = req.headers['x-device-id'] as string || req.body.deviceId;
      if (!deviceId) {
        sendError(res, 'DEVICE_ID_REQUIRED', 'Device ID required for heartbeat', 400);
        return;
      }
      const status = await DeviceService.updateHeartbeat(userId, deviceId);
      sendSuccess(res, status, 'Device heartbeat acknowledged', 200);
    } catch (error: any) {
      if (error.statusCode) {
        sendError(res, error.code, error.message, error.statusCode);
        return;
      }
      next(error);
    }
  }
}
