import { Request, Response, NextFunction } from 'express';
import { SyncService } from './sync.service.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

export class SyncController {
  static async getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const deviceId = req.device?._id.toString();
      const status = await SyncService.getSyncStatus(userId, deviceId);
      sendSuccess(res, status, 'Sync status retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  static async logBatch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const deviceId = req.device!._id.toString();

      await SyncService.logSyncBatch(userId, deviceId, req.body);
      sendSuccess(res, { logged: true }, 'Sync batch status logged successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  static async getLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const { logs, pagination } = await SyncService.getSyncLogs(userId, req.query as any);
      sendPaginated(res, logs, pagination, 'Sync logs retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}
