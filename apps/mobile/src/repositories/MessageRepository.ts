import { DatabaseManager } from '../database/DatabaseManager';
import { LocalEncryptionService } from '../database/encryption';
import { CapturedNotificationEvent } from '../../modules/rj-notification-listener';
import { SyncQueueRepository } from './SyncQueueRepository';

export interface LocalMessage {
  id: string;
  sourcePackage: string;
  sourceAppName: string;
  senderName: string;
  conversationTitle?: string;
  messageText?: string;
  messageType: 'text' | 'media' | 'system';
  receivedAt: number;
  capturedAt: number;
  deletionStatus: 'active' | 'notification_dismissed_by_user' | 'notification_cancelled_by_system';
  isGroupConversation: boolean;
  captureCompleteness: 'full' | 'partial_text' | 'title_only' | 'metadata_only';
  isFavorite: boolean;
  backupStatus: 'pending' | 'uploading' | 'synced' | 'failed';
  attachmentUri?: string;
  attachmentMimeType?: string;
  createdAt: number;
  updatedAt: number;
}

export interface MessageFilters {
  sourcePackage?: string;
  searchQuery?: string;
  backupStatus?: string;
  isFavorite?: boolean;
  limit?: number;
  offset?: number;
}

export interface ConversationGroup {
  id: string;
  senderName: string;
  sourcePackage: string;
  sourceAppName: string;
  conversationTitle?: string;
  lastMessageText?: string;
  lastReceivedAt: number;
  totalMessages: number;
}

export interface ArchiveStats {
  totalMessages: number;
  todayMessages: number;
  totalMedia: number;
  pendingSync: number;
}

export class MessageRepository {
  static async save(event: CapturedNotificationEvent): Promise<LocalMessage> {
    const db = await DatabaseManager.getDatabase();
    const now = Date.now();
    const encryptedText = LocalEncryptionService.encrypt(event.messageText || '');

    await db.runAsync(
      `INSERT OR REPLACE INTO messages (
        id, source_package, source_app_name, sender_name, conversation_title,
        message_text_encrypted, message_type, received_at, captured_at,
        deletion_status, is_group_conversation, capture_completeness,
        is_favorite, backup_status, attachment_uri, attachment_mime_type,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      event.eventId,
      event.sourcePackage,
      event.sourceAppName,
      event.senderName,
      event.conversationTitle || null,
      encryptedText,
      event.messageType,
      event.receivedAt,
      event.capturedAt,
      event.deletionStatus,
      event.isGroupConversation ? 1 : 0,
      event.captureCompleteness,
      0, // is_favorite
      'pending', // backup_status
      event.attachmentUri || null,
      event.attachmentMimeType || null,
      now,
      now
    );

    // Queue for cloud synchronization
    await SyncQueueRepository.enqueue(event.eventId, 'message', {
      eventId: event.eventId,
      sourcePackage: event.sourcePackage,
      sourceAppName: event.sourceAppName,
      senderName: event.senderName,
      conversationTitle: event.conversationTitle,
      messageText: event.messageText,
      messageType: event.messageType,
      receivedAt: event.receivedAt,
      capturedAt: event.capturedAt,
      deletionStatus: event.deletionStatus,
      isGroupConversation: event.isGroupConversation,
      captureCompleteness: event.captureCompleteness,
    });

    return {
      id: event.eventId,
      sourcePackage: event.sourcePackage,
      sourceAppName: event.sourceAppName,
      senderName: event.senderName,
      conversationTitle: event.conversationTitle,
      messageText: event.messageText,
      messageType: event.messageType,
      receivedAt: event.receivedAt,
      capturedAt: event.capturedAt,
      deletionStatus: event.deletionStatus,
      isGroupConversation: event.isGroupConversation,
      captureCompleteness: event.captureCompleteness,
      isFavorite: false,
      backupStatus: 'pending',
      attachmentUri: event.attachmentUri,
      attachmentMimeType: event.attachmentMimeType,
      createdAt: now,
      updatedAt: now,
    };
  }

  static async getAll(filters: MessageFilters = {}): Promise<LocalMessage[]> {
    const db = await DatabaseManager.getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM messages ORDER BY received_at DESC`
    );

    return rows
      .map((row) => ({
        id: row.id,
        sourcePackage: row.source_package,
        sourceAppName: row.source_app_name,
        senderName: row.sender_name,
        conversationTitle: row.conversation_title,
        messageText: LocalEncryptionService.decrypt(row.message_text_encrypted),
        messageType: row.message_type,
        receivedAt: row.received_at,
        capturedAt: row.captured_at,
        deletionStatus: row.deletion_status,
        isGroupConversation: row.is_group_conversation === 1,
        captureCompleteness: row.capture_completeness,
        isFavorite: row.is_favorite === 1,
        backupStatus: row.backup_status,
        attachmentUri: row.attachment_uri,
        attachmentMimeType: row.attachment_mime_type,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }))
      .filter((msg) => {
        if (filters.sourcePackage && filters.sourcePackage !== 'All') {
          if (msg.sourceAppName !== filters.sourcePackage && msg.sourcePackage !== filters.sourcePackage) {
            return false;
          }
        }
        if (filters.searchQuery) {
          const q = filters.searchQuery.toLowerCase();
          const matches =
            msg.senderName.toLowerCase().includes(q) ||
            (msg.messageText && msg.messageText.toLowerCase().includes(q));
          if (!matches) return false;
        }
        if (filters.backupStatus && msg.backupStatus !== filters.backupStatus) {
          return false;
        }
        if (filters.isFavorite !== undefined && msg.isFavorite !== filters.isFavorite) {
          return false;
        }
        return true;
      });
  }

  static async getById(id: string): Promise<LocalMessage | null> {
    const db = await DatabaseManager.getDatabase();
    const row = await db.getFirstAsync<any>(
      `SELECT * FROM messages WHERE id = ?`,
      id
    );

    if (!row) return null;

    return {
      id: row.id,
      sourcePackage: row.source_package,
      sourceAppName: row.source_app_name,
      senderName: row.sender_name,
      conversationTitle: row.conversation_title,
      messageText: LocalEncryptionService.decrypt(row.message_text_encrypted),
      messageType: row.message_type,
      receivedAt: row.received_at,
      capturedAt: row.captured_at,
      deletionStatus: row.deletion_status,
      isGroupConversation: row.is_group_conversation === 1,
      captureCompleteness: row.capture_completeness,
      isFavorite: row.is_favorite === 1,
      backupStatus: row.backup_status,
      attachmentUri: row.attachment_uri,
      attachmentMimeType: row.attachment_mime_type,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async toggleFavorite(id: string): Promise<boolean> {
    const db = await DatabaseManager.getDatabase();
    const current = await this.getById(id);
    if (!current) return false;

    const newFav = current.isFavorite ? 0 : 1;
    await db.runAsync(`UPDATE messages SET is_favorite = ? WHERE id = ?`, newFav, id);
    return newFav === 1;
  }

  static async delete(id: string): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(`DELETE FROM messages WHERE id = ?`, id);
  }

  static async updateBackupStatus(
    id: string,
    status: 'pending' | 'uploading' | 'synced' | 'failed'
  ): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(
      `UPDATE messages SET backup_status = ?, updated_at = ? WHERE id = ?`,
      status,
      Date.now(),
      id
    );
  }

  static async getStats(): Promise<ArchiveStats> {
    const messages = await this.getAll();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();

    const todayCount = messages.filter((m) => m.receivedAt >= todayTimestamp).length;
    const pendingCount = messages.filter((m) => m.backupStatus === 'pending').length;
    const mediaCount = messages.filter((m) => m.messageType === 'media').length;

    return {
      totalMessages: messages.length,
      todayMessages: todayCount,
      totalMedia: mediaCount,
      pendingSync: pendingCount,
    };
  }
}
