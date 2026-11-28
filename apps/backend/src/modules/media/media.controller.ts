import { Request, Response, NextFunction } from 'express';
import { MediaService } from './media.service.js';
import { sendSuccess, sendPaginated, sendError } from '../../utils/response.js';

export class MediaController {
  static async requestUploadSignature(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const deviceId = req.device!._id.toString();

      const signature = MediaService.generateUploadSignature(userId, deviceId, req.body);
      sendSuccess(res, signature, 'Cloudinary upload signature generated successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  static async completeUpload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const deviceId = req.device!._id.toString();

      const media = await MediaService.completeUpload(userId, deviceId, req.body);
      sendSuccess(res, media, 'Media upload completed and archived successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const { media, pagination } = await MediaService.listMedia(userId, req.query as any);
      sendPaginated(res, media, pagination, 'Media list retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const media = await MediaService.getMediaById(userId, req.params.id);
      if (!media) {
        sendError(res, 'MEDIA_NOT_FOUND', 'Media asset not found', 404);
        return;
      }
      sendSuccess(res, media, 'Media details retrieved', 200);
    } catch (error) {
      next(error);
    }
  }

  static async getAccessUrl(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const result = await MediaService.getAccessUrl(userId, req.params.id);
      if (!result) {
        sendError(res, 'MEDIA_NOT_FOUND', 'Media asset not found or not synced to cloud', 404);
        return;
      }
      sendSuccess(res, result, 'Media access URL generated', 200);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const deleted = await MediaService.deleteMedia(userId, req.params.id);
      if (!deleted) {
        sendError(res, 'MEDIA_NOT_FOUND', 'Media asset not found or already deleted', 404);
        return;
      }
      sendSuccess(res, { deleted: true }, 'Media record deleted successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}
