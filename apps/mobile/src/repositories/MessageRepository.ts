import { DatabaseManager } from '../database/DatabaseManager';
import { LocalEncryptionService } from '../database/encryption';
import { CapturedNotificationEvent, DeletionStatus, MediaHint } from '../../modules/rj-notification-listener';
import { SyncQueueRepository } from './SyncQueueRepository';
import { MediaRepository } from './MediaRepository';
import { MediaDiscoveryService } from '../services/MediaDiscoveryService';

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
  deletionStatus: DeletionStatus;
  isGroupConversation: boolean;
  captureCompleteness: 'full' | 'partial_text' | 'title_only' | 'metadata_only';
  isFavorite: boolean;
  backupStatus: 'pending' | 'uploading' | 'synced' | 'failed';
  attachmentUri?: string;
  attachmentMimeType?: string;
  attachmentName?: string;
  attachmentSize?: number;
  thumbnailUri?: string;
  mediaHint?: MediaHint;
  senderAvatarUri?: string;
  deletedTargetId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface MessageFilters {
  sourcePackage?: string;
  searchQuery?: string;
  backupStatus?: string;
  isFavorite?: boolean;
  deletedOnly?: boolean;
  limit?: number;
  offset?: number;
}

export interface ConversationThread {
  id: string;
  title: string;
  senderName: string;
  sourcePackage: string;
  sourceAppName: string;
  isGroup: boolean;
  avatarUri?: string;
  lastMessageText: string;
  lastMessageType: 'text' | 'media' | 'system';
  lastAttachmentUri?: string;
  lastReceivedAt: number;
  totalMessages: number;
  deletedCount: number;
  hasMedia: boolean;
  messages: LocalMessage[];
}

export interface ArchiveStats {
  totalMessages: number;
  todayMessages: number;
  totalMedia: number;
  pendingSync: number;
  deletedPreserved: number;
}

const HINT_LABELS: Record<string, string> = {
  image: '📷 Photo',
  video: '🎥 Video',
  reel: '🎬 Reel / Post',
  snap: '👻 Snap',
  audio: '🎵 Audio',
  voice: '🎤 Voice message',
  document: '📄 Document',
  attachment: '📎 Attachment',
};

/** Short preview text for lists. */
export function messagePreview(m: LocalMessage): string {
  if (m.deletionStatus === 'deletion_notice') return '🚫 This message was deleted';
  if (m.messageText) return m.messageText;
  if (m.attachmentName) return `📄 ${m.attachmentName}`;
  if (m.mediaHint) return HINT_LABELS[m.mediaHint] || '📎 Attachment';
  if (m.attachmentMimeType?.startsWith('image/')) return '📷 Photo';
  if (m.attachmentMimeType?.startsWith('video/')) return '🎥 Video';
  if (m.attachmentUri) return '📎 Attachment';
  return '';
}

/** Stable, URL-safe id for a chat key (avoids special characters in routes). */
function chatIdFor(key: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = (Math.imul(h2, 31) + c) >>> 0;
  }
  return `c${h1.toString(36)}${h2.toString(36)}`;
}

function chatKeyFor(m: LocalMessage): string {
  const name = m.conversationTitle || m.senderName;
  return `${m.sourcePackage}|${name}`;
}

function rowToMessage(row: any): LocalMessage {
  return {
    id: row.id,
    sourcePackage: row.source_package,
    sourceAppName: row.source_app_name,
    senderName: row.sender_name,
    conversationTitle: row.conversation_title || undefined,
    messageText: LocalEncryptionService.decrypt(row.message_text_encrypted) || undefined,
    messageType: row.message_type,
    receivedAt: row.received_at,
    capturedAt: row.captured_at,
    deletionStatus: row.deletion_status,
    isGroupConversation: row.is_group_conversation === 1,
    captureCompleteness: row.capture_completeness,
    isFavorite: row.is_favorite === 1,
    backupStatus: row.backup_status,
    attachmentUri: row.attachment_uri || undefined,
    attachmentMimeType: row.attachment_mime_type || undefined,
    attachmentName: row.attachment_name || undefined,
    attachmentSize: row.attachment_size || undefined,
    thumbnailUri: row.thumbnail_uri || undefined,
    mediaHint: row.media_hint || undefined,
    senderAvatarUri: row.sender_avatar_uri || undefined,
    deletedTargetId: row.deleted_target_id || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class MessageRepository {
  /**
   * Saves a captured message. Idempotent: the same eventId is never stored twice.
   * Returns false when the message already existed.
   */
  static async save(event: CapturedNotificationEvent): Promise<boolean> {
    const db = await DatabaseManager.getDatabase();
    const now = Date.now();

    if (event.senderName === 'System Event' || event.messageType === 'system') return false;

    const existing = await db.getFirstAsync<{ id: string }>(`SELECT id FROM messages WHERE id = ?`, event.eventId);
    if (existing) return false;

    const encryptedText = LocalEncryptionService.encrypt(event.messageText || '');
    let deletionStatus: DeletionStatus = event.deletionStatus || 'active';

    // If a deletion notice pointing to this message already arrived earlier, mark as deleted immediately.
    if (deletionStatus !== 'deletion_notice') {
      const priorNotice = await db.getFirstAsync<{ id: string }>(
        `SELECT id FROM messages WHERE deleted_target_id = ? LIMIT 1`,
        event.eventId
      );
      if (priorNotice) {
        deletionStatus = 'deleted_by_sender';
      }
    }

    await db.runAsync(
      `INSERT OR IGNORE INTO messages (
        id, source_package, source_app_name, sender_name, conversation_title,
        message_text_encrypted, message_type, received_at, captured_at,
        deletion_status, is_group_conversation, capture_completeness,
        is_favorite, backup_status, attachment_uri, attachment_mime_type,
        created_at, updated_at,
        attachment_name, attachment_size, media_hint, sender_avatar_uri, deleted_target_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      event.eventId,
      event.sourcePackage,
      event.sourceAppName,
      event.senderName,
      event.conversationTitle || null,
      encryptedText,
      event.messageType,
      event.receivedAt,
      event.capturedAt,
      deletionStatus,
      event.isGroupConversation ? 1 : 0,
      event.captureCompleteness,
      0,
      'pending',
      event.attachmentUri || null,
      event.attachmentMimeType || null,
      now,
      now,
      event.attachmentName || null,
      event.attachmentSize || null,
      event.mediaHint || null,
      event.senderAvatarUri || null,
      event.deletedTargetId || null
    );

    // "This message was deleted" notice: flag the original message as deleted by the sender.
    if (event.deletionStatus === 'deletion_notice' && event.deletedTargetId) {
      await db.runAsync(
        `UPDATE messages SET deletion_status = 'deleted_by_sender', updated_at = ? WHERE id = ?`,
        now,
        event.deletedTargetId
      );
    }

    // Inline attachment that came inside the notification itself (e.g. Instagram picture).
    if (event.attachmentUri) {
      try {
        const name =
          event.attachmentName ||
          event.attachmentUri.split('/').pop() ||
          `${event.sourceAppName}_${event.receivedAt}`;
        await MediaRepository.save({
          id: `inline-${event.eventId}`,
          messageId: event.eventId,
          originalName: decodeURIComponent(name),
          filePath: event.attachmentUri,
          mimeType: event.attachmentMimeType || 'image/jpeg',
          fileSize: event.attachmentSize || 0,
          mediaCategory: MediaDiscoveryService.determineCategory(name, event.attachmentMimeType || ''),
          backupStatus: 'pending',
          senderName: event.senderName,
          sourceAppName: event.sourceAppName,
          conversationTitle: event.conversationTitle || undefined,
        });
      } catch {
        // media index is best effort; the message row already holds the attachment
      }
    }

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
      deletionStatus: event.deletionStatus === 'deletion_notice' ? 'active' : event.deletionStatus,
      isGroupConversation: event.isGroupConversation,
      captureCompleteness: event.captureCompleteness,
    });

    return true;
  }

  /** Attaches a preserved file to an already stored message. */
  static async attachFile(
    messageId: string,
    file: { uri: string; mimeType: string; name: string; size: number; thumbnailUri?: string | null }
  ): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(
      `UPDATE messages SET attachment_uri = ?, attachment_mime_type = ?, attachment_name = ?,
         attachment_size = ?, thumbnail_uri = ?, message_type = 'media', updated_at = ? WHERE id = ?`,
      file.uri,
      file.mimeType,
      file.name,
      file.size,
      file.thumbnailUri || null,
      Date.now(),
      messageId
    );
  }

  static async getAll(filters: MessageFilters = {}): Promise<LocalMessage[]> {
    const db = await DatabaseManager.getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM messages
       WHERE sender_name != 'System Event' AND message_type != 'system'
       ORDER BY received_at DESC`
    );

    const filtered = rows.map(rowToMessage).filter((msg) => {
      if (filters.sourcePackage && filters.sourcePackage.toLowerCase() !== 'all') {
        const target = filters.sourcePackage.toLowerCase();
        if (
          !msg.sourcePackage.toLowerCase().includes(target) &&
          !msg.sourceAppName.toLowerCase().includes(target)
        ) {
          return false;
        }
      }
      if (filters.searchQuery) {
        const q = filters.searchQuery.toLowerCase();
        const matches =
          msg.senderName.toLowerCase().includes(q) ||
          (msg.conversationTitle || '').toLowerCase().includes(q) ||
          (msg.messageText || '').toLowerCase().includes(q) ||
          (msg.attachmentName || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (filters.backupStatus && msg.backupStatus !== filters.backupStatus) return false;
      if (filters.isFavorite !== undefined && msg.isFavorite !== filters.isFavorite) return false;
      return true;
    });

    const offset = filters.offset || 0;
    return filters.limit ? filtered.slice(offset, offset + filters.limit) : filtered.slice(offset);
  }

  static async getById(id: string): Promise<LocalMessage | null> {
    const db = await DatabaseManager.getDatabase();
    const row = await db.getFirstAsync<any>(`SELECT * FROM messages WHERE id = ?`, id);
    return row ? rowToMessage(row) : null;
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

  static async getConversations(filters: MessageFilters = {}): Promise<ConversationThread[]> {
    const allMessages = await this.getAll({ ...filters, limit: undefined, offset: undefined });
    const groupsMap = new Map<string, LocalMessage[]>();

    for (const msg of allMessages) {
      const key = chatKeyFor(msg);
      if (!groupsMap.has(key)) groupsMap.set(key, []);
      groupsMap.get(key)!.push(msg);
    }

    const threads: ConversationThread[] = [];
    for (const [key, msgs] of groupsMap.entries()) {
      msgs.sort((a, b) => a.receivedAt - b.receivedAt || a.capturedAt - b.capturedAt);
      const latest = msgs[msgs.length - 1];
      const isGroup = msgs.some((m) => m.isGroupConversation);
      const avatarUri = [...msgs].reverse().find((m) => m.senderAvatarUri)?.senderAvatarUri;

      threads.push({
        id: chatIdFor(key),
        title: latest.conversationTitle || latest.senderName,
        senderName: latest.senderName,
        sourcePackage: latest.sourcePackage,
        sourceAppName: latest.sourceAppName,
        isGroup,
        avatarUri,
        lastMessageText:
          (isGroup && latest.senderName !== 'You' ? `${latest.senderName}: ` : latest.senderName === 'You' ? 'You: ' : '') +
          messagePreview(latest),
        lastMessageType: latest.messageType,
        lastAttachmentUri: latest.attachmentUri,
        lastReceivedAt: latest.receivedAt,
        totalMessages: msgs.length,
        deletedCount: msgs.filter((m) => m.deletionStatus === 'deleted_by_sender').length,
        hasMedia: msgs.some((m) => !!m.attachmentUri || !!m.mediaHint),
        messages: msgs,
      });
    }

    threads.sort((a, b) => b.lastReceivedAt - a.lastReceivedAt);
    if (filters.deletedOnly) {
      return threads.filter(
        (t) => t.deletedCount > 0 || t.messages.some((m) => m.deletionStatus === 'deletion_notice')
      );
    }
    return threads;
  }

  static async getConversationById(id: string): Promise<ConversationThread | null> {
    const conversations = await this.getConversations();
    return conversations.find((c) => c.id === id) || null;
  }

  /** Conversation id that a given message belongs to (used when opening a single message). */
  static conversationIdForMessage(m: LocalMessage): string {
    return chatIdFor(chatKeyFor(m));
  }

  static async getStats(): Promise<ArchiveStats> {
    const messages = await this.getAll();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();
    const mediaCount = await MediaRepository.count();

    return {
      totalMessages: messages.length,
      todayMessages: messages.filter((m) => m.receivedAt >= todayTimestamp).length,
      totalMedia: mediaCount,
      pendingSync: messages.filter((m) => m.backupStatus === 'pending').length,
      deletedPreserved: messages.filter((m) => m.deletionStatus === 'deleted_by_sender').length,
    };
  }
}
