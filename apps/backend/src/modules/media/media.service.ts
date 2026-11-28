import { Types } from 'mongoose';
import { Media, IMediaDocument } from '../../models/Media.js';
import { Message } from '../../models/Message.js';
import { CloudinaryService, UploadSignatureResponse } from '../../config/cloudinary.js';
import {
  RequestUploadSignatureInput,
  CompleteUploadInput,
  ListMediaQueryInput,
} from './media.validator.js';
import { logger } from '../../utils/logger.js';

export class MediaService {
  /**
   * Generates secure Cloudinary upload signature for client direct-upload
   */
  static generateUploadSignature(
    userId: string,
    deviceId: string,
    input: RequestUploadSignatureInput
  ): UploadSignatureResponse & { expectedChecksum: string } {
    const signatureData = CloudinaryService.generateUploadSignature(userId, input.originalFilename);
    return {
      ...signatureData,
      expectedChecksum: input.checksumSha256,
    };
  }

  /**
   * Completes media upload record once client finishes Cloudinary signed upload
   */
  static async completeUpload(
    userId: string,
    deviceId: string,
    input: CompleteUploadInput
  ): Promise<any> {
    const media = await Media.create({
      userId: new Types.ObjectId(userId),
      deviceId: new Types.ObjectId(deviceId),
      originalName: input.originalName,
      mimeType: input.mimeType,
      fileSize: input.fileSize,
      mediaCategory: input.mediaCategory,
      cloudAssetId: input.cloudAssetId,
      resourceType: input.resourceType,
      checksumSha256: input.checksumSha256,
      messageId: input.messageId ? new Types.ObjectId(input.messageId) : undefined,
      encryptionMetadata: input.encryptionMetadata,
      backupStatus: 'synced',
    });

    // Link to message if messageId provided
    if (input.messageId) {
      await Message.findOneAndUpdate(
        { _id: new Types.ObjectId(input.messageId), userId: new Types.ObjectId(userId) },
        { $addToSet: { mediaIds: media._id } }
      );
    }

    logger.info('Media asset archived and recorded', {
      mediaId: media._id.toString(),
      userId,
      cloudAssetId: input.cloudAssetId,
    });

    return {
      id: media._id.toString(),
      originalName: media.originalName,
      mimeType: media.mimeType,
      fileSize: media.fileSize,
      mediaCategory: media.mediaCategory,
      cloudAssetId: media.cloudAssetId,
      resourceType: media.resourceType,
      backupStatus: media.backupStatus,
      createdAt: media.createdAt.toISOString(),
    };
  }

  /**
   * Retrieves paginated list of media files for authenticated user
   */
  static async listMedia(userId: string, query: ListMediaQueryInput) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = { userId: new Types.ObjectId(userId) };

    if (query.category) {
      filter.mediaCategory = query.category;
    }
    if (query.backupStatus) {
      filter.backupStatus = query.backupStatus;
    }

    const [total, mediaList] = await Promise.all([
      Media.countDocuments(filter),
      Media.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      media: mediaList.map((m: any) => ({
        id: m._id.toString(),
        originalName: m.originalName,
        mimeType: m.mimeType,
        fileSize: m.fileSize,
        mediaCategory: m.mediaCategory,
        cloudAssetId: m.cloudAssetId,
        resourceType: m.resourceType,
        backupStatus: m.backupStatus,
        checksumSha256: m.checksumSha256,
        createdAt: m.createdAt.toISOString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  /**
   * Retrieves single media record by ID
   */
  static async getMediaById(userId: string, mediaId: string) {
    const media = await Media.findOne({
      _id: new Types.ObjectId(mediaId),
      userId: new Types.ObjectId(userId),
    }).lean();

    if (!media) {
      return null;
    }

    return {
      id: (media as any)._id.toString(),
      originalName: (media as any).originalName,
      mimeType: (media as any).mimeType,
      fileSize: (media as any).fileSize,
      mediaCategory: (media as any).mediaCategory,
      cloudAssetId: (media as any).cloudAssetId,
      resourceType: (media as any).resourceType,
      backupStatus: (media as any).backupStatus,
      checksumSha256: (media as any).checksumSha256,
      createdAt: (media as any).createdAt.toISOString(),
    };
  }

  /**
   * Generates temporary signed access URL for viewing/downloading authenticated asset
   */
  static async getAccessUrl(
    userId: string,
    mediaId: string
  ): Promise<{ accessUrl: string; expiresAtSeconds: number } | null> {
    const media = await Media.findOne({
      _id: new Types.ObjectId(mediaId),
      userId: new Types.ObjectId(userId),
    }).lean();

    if (!media || !(media as any).cloudAssetId) {
      return null;
    }

    const accessUrl = CloudinaryService.generateAccessUrl(
      (media as any).cloudAssetId,
      (media as any).resourceType || 'image'
    );

    return {
      accessUrl,
      expiresAtSeconds: 600, // 10 minutes
    };
  }

  /**
   * Deletes media file from Cloudinary and database
   */
  static async deleteMedia(userId: string, mediaId: string): Promise<boolean> {
    const media = await Media.findOne({
      _id: new Types.ObjectId(mediaId),
      userId: new Types.ObjectId(userId),
    });

    if (!media) {
      return false;
    }

    if (media.cloudAssetId) {
      await CloudinaryService.deleteAsset(media.cloudAssetId, media.resourceType || 'image');
    }

    await Media.deleteOne({ _id: media._id });

    // Remove reference from message
    if (media.messageId) {
      await Message.updateOne(
        { _id: media.messageId, userId: new Types.ObjectId(userId) },
        { $pull: { mediaIds: media._id } }
      );
    }

    logger.info('Media asset deleted', { mediaId, userId });
    return true;
  }
}
