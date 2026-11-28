import { Request, Response, NextFunction } from 'express';
import { MessagesService } from './messages.service.js';
import { sendSuccess, sendPaginated, sendError } from '../../utils/response.js';

export class MessagesController {
  static async sync(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const deviceId = req.device!._id.toString();
      const { messages } = req.body;

      const result = await MessagesService.syncBatch(userId, deviceId, messages);
      sendSuccess(res, result, 'Message batch synchronized successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const query = req.query as any;
      const { messages, pagination } = await MessagesService.listMessages(userId, query);
      sendPaginated(res, messages, pagination, 'Messages fetched successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const message = await MessagesService.getById(userId, req.params.id);
      if (!message) {
        sendError(res, 'MESSAGE_NOT_FOUND', 'Archived message not found', 404);
        return;
      }
      sendSuccess(res, message, 'Message details retrieved', 200);
    } catch (error) {
      next(error);
    }
  }

  static async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const stats = await MessagesService.getStats(userId);
      sendSuccess(res, stats, 'Archive statistics retrieved', 200);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const deleted = await MessagesService.deleteMessage(userId, req.params.id);
      if (!deleted) {
        sendError(res, 'MESSAGE_NOT_FOUND', 'Archived message not found or already deleted', 404);
        return;
      }
      sendSuccess(res, { deleted: true }, 'Archived message deleted successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}
