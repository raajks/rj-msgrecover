import { Request, Response, NextFunction } from 'express';
import { PrivacyService } from './privacy.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';

export class PrivacyController {
  static async recordConsent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const deviceId = req.device!._id.toString();

      const result = await PrivacyService.recordConsent(userId, deviceId, req.body);
      sendSuccess(res, result, 'User consent recorded successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async getConsentHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const history = await PrivacyService.getConsentHistory(userId);
      sendSuccess(res, history, 'Consent audit trail retrieved', 200);
    } catch (error) {
      next(error);
    }
  }

  static async getSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const summary = await PrivacyService.getPrivacySummary(userId);
      sendSuccess(res, summary, 'Privacy summary retrieved', 200);
    } catch (error) {
      next(error);
    }
  }

  static async exportData(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const exportPayload = await PrivacyService.exportArchiveData(userId);
      sendSuccess(res, exportPayload, 'Personal archive exported successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  static async deleteAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const { password } = req.body;

      const result = await PrivacyService.deleteUserAccount(userId, password);
      sendSuccess(res, result, 'User account and all personal data permanently deleted', 200);
    } catch (error) {
      next(error);
    }
  }
}
