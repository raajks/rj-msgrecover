import { Types } from 'mongoose';
import { User } from '../../models/User.js';
import { Device } from '../../models/Device.js';
import { Message } from '../../models/Message.js';
import { Media } from '../../models/Media.js';
import { SyncLog } from '../../models/SyncLog.js';
import { ConsentLog } from '../../models/ConsentLog.js';
import { CloudinaryService } from '../../config/cloudinary.js';
import { RecordConsentInput } from './privacy.validator.js';
import { verifyPassword } from '../../utils/hash.js';
import { logger } from '../../utils/logger.js';

export class PrivacyService {
  /**
   * Records user explicit consent grant or revocation for legal audit compliance
   */
  static async recordConsent(
    userId: string,
    deviceId: string,
    input: RecordConsentInput
  ) {
    const userObjectId = new Types.ObjectId(userId);
    const deviceObjectId = new Types.ObjectId(deviceId);

    const log = await ConsentLog.create({
      userId: userObjectId,
      deviceId: deviceObjectId,
      consentVersion: input.consentVersion,
      disclosureVersion: input.disclosureVersion,
      notificationAccessGranted: input.notificationAccessGranted,
      cloudBackupAccepted: input.cloudBackupAccepted,
      mediaAccessGranted: input.mediaAccessGranted,
      acceptedAt: new Date(),
      revokedAt: input.revoked ? new Date() : undefined,
    });

    logger.info('User consent record updated', {
      userId,
      consentVersion: input.consentVersion,
      cloudBackupAccepted: input.cloudBackupAccepted,
    });

    return {
      id: log._id.toString(),
      consentVersion: log.consentVersion,
      disclosureVersion: log.disclosureVersion,
      notificationAccessGranted: log.notificationAccessGranted,
      cloudBackupAccepted: log.cloudBackupAccepted,
      mediaAccessGranted: log.mediaAccessGranted,
      acceptedAt: log.acceptedAt.toISOString(),
      revokedAt: log.revokedAt ? log.revokedAt.toISOString() : null,
    };
  }

  /**
   * Retrieves full consent history for user account
   */
  static async getConsentHistory(userId: string) {
    const userObjectId = new Types.ObjectId(userId);
    const logs = await ConsentLog.find({ userId: userObjectId }).sort({ createdAt: -1 }).lean();

    return logs.map((l: any) => ({
      id: l._id.toString(),
      consentVersion: l.consentVersion,
      disclosureVersion: l.disclosureVersion,
      notificationAccessGranted: l.notificationAccessGranted,
      cloudBackupAccepted: l.cloudBackupAccepted,
      mediaAccessGranted: l.mediaAccessGranted,
      acceptedAt: l.acceptedAt.toISOString(),
      revokedAt: l.revokedAt ? l.revokedAt.toISOString() : null,
    }));
  }

  /**
   * Retrieves personal data summary for GDPR / Google Play data safety review
   */
  static async getPrivacySummary(userId: string) {
    const userObjectId = new Types.ObjectId(userId);

    const [user, messageCount, mediaCount, deviceCount, latestConsent] = await Promise.all([
      User.findById(userObjectId).select('name email createdAt status').lean(),
      Message.countDocuments({ userId: userObjectId }),
      Media.countDocuments({ userId: userObjectId }),
      Device.countDocuments({ userId: userObjectId }),
      ConsentLog.findOne({ userId: userObjectId }).sort({ createdAt: -1 }).lean(),
    ]);

    if (!user) {
      const error: any = new Error('User account not found');
      error.code = 'USER_NOT_FOUND';
      error.statusCode = 404;
      throw error;
    }

    return {
      user: {
        id: (user as any)._id.toString(),
        name: (user as any).name,
        email: (user as any).email,
        memberSince: (user as any).createdAt.toISOString(),
        status: (user as any).status,
      },
      counts: {
        messagesArchived: messageCount,
        mediaFilesPreserved: mediaCount,
        authorizedDevices: deviceCount,
      },
      latestConsent: latestConsent
        ? {
            version: (latestConsent as any).consentVersion,
            cloudBackupAccepted: (latestConsent as any).cloudBackupAccepted,
            acceptedAt: (latestConsent as any).acceptedAt.toISOString(),
          }
        : null,
      retentionPolicy: 'Controlled by device owner with optional permanent cloud purge',
    };
  }

  /**
   * Generates full personal data export in machine-readable JSON format
   */
  static async exportArchiveData(userId: string) {
    const userObjectId = new Types.ObjectId(userId);

    const [user, messages, media, devices, consents] = await Promise.all([
      User.findById(userObjectId).select('name email preferences createdAt updatedAt').lean(),
      Message.find({ userId: userObjectId }).sort({ receivedAt: -1 }).lean(),
      Media.find({ userId: userObjectId }).sort({ createdAt: -1 }).lean(),
      Device.find({ userId: userObjectId }).select('deviceName platform authorizationStatus lastSeenAt createdAt').lean(),
      ConsentLog.find({ userId: userObjectId }).sort({ createdAt: -1 }).lean(),
    ]);

    if (!user) {
      const error: any = new Error('User account not found');
      error.code = 'USER_NOT_FOUND';
      error.statusCode = 404;
      throw error;
    }

    return {
      exportMetadata: {
        application: 'RJ MsgRecover',
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        format: 'GDPR/CCPA Machine-Readable Archive JSON',
        ownerEmail: (user as any).email,
      },
      userProfile: {
        name: (user as any).name,
        email: (user as any).email,
        preferences: (user as any).preferences,
        accountCreated: (user as any).createdAt.toISOString(),
      },
      messages: messages.map((m: any) => ({
        eventId: m.eventId,
        sourceAppName: m.sourceAppName,
        sourcePackage: m.sourcePackage,
        senderName: m.senderName,
        conversationTitle: m.conversationTitle,
        messageText: m.messageText,
        receivedAt: m.receivedAt.toISOString(),
        capturedAt: m.capturedAt.toISOString(),
        deletionStatus: m.deletionStatus,
        isGroupConversation: m.isGroupConversation,
        captureCompleteness: m.captureCompleteness,
      })),
      media: media.map((m: any) => ({
        originalName: m.originalName,
        mimeType: m.mimeType,
        fileSize: m.fileSize,
        mediaCategory: m.mediaCategory,
        checksumSha256: m.checksumSha256,
        backupStatus: m.backupStatus,
        archivedAt: m.createdAt.toISOString(),
      })),
      devices: devices.map((d: any) => ({
        deviceName: d.deviceName,
        platform: d.platform,
        authorizationStatus: d.authorizationStatus,
        lastSeenAt: d.lastSeenAt ? d.lastSeenAt.toISOString() : null,
      })),
      consentAuditTrail: consents.map((c: any) => ({
        consentVersion: c.consentVersion,
        cloudBackupAccepted: c.cloudBackupAccepted,
        acceptedAt: c.acceptedAt.toISOString(),
      })),
    };
  }

  /**
   * Completely purges user account and all personal data across DB and Cloudinary
   * Fulfills Google Play Account Deletion & GDPR Right to Erasure requirements
   */
  static async deleteUserAccount(userId: string, passwordConfirm?: string) {
    const userObjectId = new Types.ObjectId(userId);
    const user = await User.findById(userObjectId);

    if (!user) {
      const error: any = new Error('User account not found');
      error.code = 'USER_NOT_FOUND';
      error.statusCode = 404;
      throw error;
    }

    if (passwordConfirm) {
      const valid = await verifyPassword(user.passwordHash, passwordConfirm);
      if (!valid) {
        const error: any = new Error('Invalid password confirmation for account deletion');
        error.code = 'INVALID_PASSWORD';
        error.statusCode = 401;
        throw error;
      }
    }

    // 1. Delete all Cloudinary assets
    const userMedia = await Media.find({ userId: userObjectId }).select('cloudAssetId resourceType');
    for (const item of userMedia) {
      if (item.cloudAssetId) {
        try {
          await CloudinaryService.deleteAsset(item.cloudAssetId, item.resourceType || 'image');
        } catch (err: any) {
          logger.warn('Failed to delete Cloudinary asset during account deletion', {
            cloudAssetId: item.cloudAssetId,
            error: err.message,
          });
        }
      }
    }

    // 2. Cascade delete all documents
    const [msgRes, mediaRes, devRes, syncRes, consentRes, userRes] = await Promise.all([
      Message.deleteMany({ userId: userObjectId }),
      Media.deleteMany({ userId: userObjectId }),
      Device.deleteMany({ userId: userObjectId }),
      SyncLog.deleteMany({ userId: userObjectId }),
      ConsentLog.deleteMany({ userId: userObjectId }),
      User.deleteOne({ _id: userObjectId }),
    ]);

    logger.info('User account permanently purged', {
      userId,
      deletedMessages: msgRes.deletedCount,
      deletedMedia: mediaRes.deletedCount,
      deletedDevices: devRes.deletedCount,
    });

    return {
      deleted: true,
      purgedAt: new Date().toISOString(),
      purgedRecords: {
        messages: msgRes.deletedCount,
        media: mediaRes.deletedCount,
        devices: devRes.deletedCount,
        syncLogs: syncRes.deletedCount,
        consentLogs: consentRes.deletedCount,
      },
    };
  }
}
