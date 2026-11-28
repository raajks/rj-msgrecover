import { Types } from 'mongoose';
import { SyncLog } from '../../models/SyncLog.js';
import { Message } from '../../models/Message.js';
import { Media } from '../../models/Media.js';
import { LogSyncBatchInput, SyncLogsQueryInput } from './sync.validator.js';

export class SyncService {
  /**
   * Retrieves overall cloud backup status summary for user
   */
  static async getSyncStatus(userId: string, deviceId?: string) {
    const userObjectId = new Types.ObjectId(userId);

    const [
      totalMessages,
      syncedMessages,
      pendingMessages,
      totalMedia,
      syncedMedia,
      lastMessageSync,
    ] = await Promise.all([
      Message.countDocuments({ userId: userObjectId }),
      Message.countDocuments({ userId: userObjectId, backupStatus: 'synced' }),
      Message.countDocuments({ userId: userObjectId, backupStatus: 'pending' }),
      Media.countDocuments({ userId: userObjectId }),
      Media.countDocuments({ userId: userObjectId, backupStatus: 'synced' }),
      Message.findOne({ userId: userObjectId, backupStatus: 'synced' })
        .sort({ updatedAt: -1 })
        .select('updatedAt')
        .lean(),
    ]);

    return {
      messages: {
        total: totalMessages,
        synced: syncedMessages,
        pending: pendingMessages,
      },
      media: {
        total: totalMedia,
        synced: syncedMedia,
      },
      lastSyncedAt: lastMessageSync ? (lastMessageSync as any).updatedAt.toISOString() : null,
      serverTimestamp: new Date().toISOString(),
    };
  }

  /**
   * Logs or updates sync event records
   */
  static async logSyncBatch(
    userId: string,
    deviceId: string,
    input: LogSyncBatchInput
  ): Promise<void> {
    const userObjectId = new Types.ObjectId(userId);
    const deviceObjectId = new Types.ObjectId(deviceId);

    const operations = input.recordIds.map((recordId) => ({
      updateOne: {
        filter: {
          userId: userObjectId,
          deviceId: deviceObjectId,
          recordId,
          syncType: input.syncType,
        },
        update: {
          $set: {
            status: input.status,
            errorCode: input.errorCode,
            errorMessage: input.errorMessage,
            completedAt: input.status === 'completed' ? new Date() : undefined,
            lastAttemptAt: new Date(),
          },
          $inc: { retryCount: input.status === 'failed' ? 1 : 0 },
        },
        upsert: true,
      },
    }));

    await SyncLog.bulkWrite(operations);
  }

  /**
   * Retrieves paginated sync logs for user's device
   */
  static async getSyncLogs(userId: string, query: SyncLogsQueryInput) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = { userId: new Types.ObjectId(userId) };

    if (query.status) {
      filter.status = query.status;
    }

    const [total, logs] = await Promise.all([
      SyncLog.countDocuments(filter),
      SyncLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      logs: logs.map((l: any) => ({
        id: l._id.toString(),
        recordId: l.recordId,
        syncType: l.syncType,
        status: l.status,
        retryCount: l.retryCount,
        lastAttemptAt: l.lastAttemptAt ? l.lastAttemptAt.toISOString() : null,
        completedAt: l.completedAt ? l.completedAt.toISOString() : null,
        errorCode: l.errorCode,
        errorMessage: l.errorMessage,
        createdAt: l.createdAt.toISOString(),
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
}
