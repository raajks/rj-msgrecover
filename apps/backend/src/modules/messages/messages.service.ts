import { Types } from 'mongoose';
import { Message, IMessageDocument } from '../../models/Message.js';
import { SyncLog } from '../../models/SyncLog.js';

export interface SyncMessageItem {
  eventId: string;
  sourcePackage: string;
  sourceAppName: string;
  senderName: string;
  conversationTitle?: string | null;
  messageText?: string | null;
  messageType: 'text' | 'media' | 'system' | 'call_log';
  receivedAt: number;
  capturedAt: number;
  deletionStatus: 'active' | 'notification_dismissed_by_user' | 'notification_cancelled_by_system' | 'removed_from_shade' | 'unknown';
  isGroupConversation: boolean;
  captureCompleteness: 'full' | 'partial_text' | 'title_only' | 'metadata_only';
}

export class MessagesService {
  /**
   * Idempotent batch synchronization of messages
   */
  static async syncBatch(
    userId: string,
    deviceId: string,
    items: SyncMessageItem[]
  ): Promise<{ syncedCount: number; duplicateCount: number }> {
    let syncedCount = 0;
    let duplicateCount = 0;

    for (const item of items) {
      try {
        const receivedDate = new Date(item.receivedAt);
        const capturedDate = new Date(item.capturedAt);

        const res = await Message.findOneAndUpdate(
          { userId: new Types.ObjectId(userId), eventId: item.eventId },
          {
            $set: {
              deviceId: new Types.ObjectId(deviceId),
              sourcePackage: item.sourcePackage,
              sourceAppName: item.sourceAppName,
              senderName: item.senderName,
              conversationTitle: item.conversationTitle || '',
              messageText: item.messageText || '',
              messageType: item.messageType,
              receivedAt: receivedDate,
              capturedAt: capturedDate,
              deletionStatus: item.deletionStatus,
              isGroupConversation: item.isGroupConversation,
              captureCompleteness: item.captureCompleteness,
              backupStatus: 'synced',
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        if (res.createdAt.getTime() === res.updatedAt.getTime()) {
          syncedCount++;
        } else {
          duplicateCount++;
        }

        // Log sync history
        await SyncLog.create({
          userId: new Types.ObjectId(userId),
          deviceId: new Types.ObjectId(deviceId),
          recordId: item.eventId,
          syncType: 'message',
          status: 'completed',
          retryCount: 0,
          completedAt: new Date(),
        });
      } catch (err: any) {
        await SyncLog.create({
          userId: new Types.ObjectId(userId),
          deviceId: new Types.ObjectId(deviceId),
          recordId: item.eventId,
          syncType: 'message',
          status: 'failed',
          retryCount: 1,
          errorCode: 'SYNC_ERROR',
          errorMessage: err.message,
        });
      }
    }

    return { syncedCount, duplicateCount };
  }

  static async listMessages(
    userId: string,
    query: {
      page?: number;
      limit?: number;
      sourcePackage?: string;
      senderName?: string;
      search?: string;
      backupStatus?: string;
    }
  ) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = { userId: new Types.ObjectId(userId) };

    if (query.sourcePackage && query.sourcePackage !== 'All') {
      filter.sourcePackage = query.sourcePackage;
    }
    if (query.senderName) {
      filter.senderName = new RegExp(query.senderName, 'i');
    }
    if (query.backupStatus) {
      filter.backupStatus = query.backupStatus;
    }
    if (query.search) {
      filter.$or = [
        { senderName: new RegExp(query.search, 'i') },
        { messageText: new RegExp(query.search, 'i') },
      ];
    }

    const [total, messages] = await Promise.all([
      Message.countDocuments(filter),
      Message.find(filter)
        .sort({ receivedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      messages: messages.map((m) => ({
        id: m._id.toString(),
        eventId: m.eventId,
        sourcePackage: m.sourcePackage,
        sourceAppName: m.sourceAppName,
        senderName: m.senderName,
        conversationTitle: m.conversationTitle,
        messageText: m.messageText,
        messageType: m.messageType,
        receivedAt: m.receivedAt.toISOString(),
        capturedAt: m.capturedAt.toISOString(),
        deletionStatus: m.deletionStatus,
        isGroupConversation: m.isGroupConversation,
        captureCompleteness: m.captureCompleteness,
        isFavorite: m.isFavorite,
        backupStatus: m.backupStatus,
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

  static async getById(userId: string, messageId: string) {
    const message = await Message.findOne({
      _id: messageId,
      userId: new Types.ObjectId(userId),
    }).lean();

    if (!message) return null;

    return {
      id: message._id.toString(),
      eventId: message.eventId,
      sourcePackage: message.sourcePackage,
      sourceAppName: message.sourceAppName,
      senderName: message.senderName,
      conversationTitle: message.conversationTitle,
      messageText: message.messageText,
      messageType: message.messageType,
      receivedAt: message.receivedAt.toISOString(),
      capturedAt: message.capturedAt.toISOString(),
      deletionStatus: message.deletionStatus,
      isGroupConversation: message.isGroupConversation,
      captureCompleteness: message.captureCompleteness,
      isFavorite: message.isFavorite,
      backupStatus: message.backupStatus,
    };
  }

  static async getStats(userId: string) {
    const uId = new Types.ObjectId(userId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [total, todayCount, appBreakdown] = await Promise.all([
      Message.countDocuments({ userId: uId }),
      Message.countDocuments({ userId: uId, receivedAt: { $gte: today } }),
      Message.aggregate([
        { $match: { userId: uId } },
        { $group: { _id: '$sourceAppName', count: { $sum: 1 } } },
      ]),
    ]);

    return {
      totalMessages: total,
      todayMessages: todayCount,
      appBreakdown: appBreakdown.map((item) => ({
        app: item._id,
        count: item.count,
      })),
    };
  }

  static async deleteMessage(userId: string, messageId: string): Promise<boolean> {
    const res = await Message.deleteOne({
      _id: messageId,
      userId: new Types.ObjectId(userId),
    });
    return res.deletedCount === 1;
  }
}
