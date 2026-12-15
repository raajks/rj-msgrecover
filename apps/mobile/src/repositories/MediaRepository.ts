import { DatabaseManager } from '../database/DatabaseManager';

export type MediaCategory = 'image' | 'video' | 'document' | 'audio' | 'voice_note' | 'other';

export interface LocalMediaRecord {
  id: string;
  messageId?: string;
  originalName: string;
  filePath: string;
  thumbnailPath?: string;
  mimeType: string;
  fileSize: number;
  mediaCategory: MediaCategory;
  checksumSha256?: string;
  cloudAssetId?: string;
  backupStatus: 'pending' | 'uploading' | 'synced' | 'failed' | 'excluded';
  senderName: string;
  sourceAppName: string;
  conversationTitle?: string;
  createdAt: number;
  updatedAt: number;
}

export interface MediaStorageStats {
  totalBytes: number;
  imageBytes: number;
  videoBytes: number;
  documentBytes: number;
  audioBytes: number;
  totalCount: number;
  categoryCounts: {
    image: number;
    video: number;
    document: number;
    audio: number;
    other: number;
  };
}

export class MediaRepository {
  static async save(
    record: Omit<LocalMediaRecord, 'createdAt' | 'updatedAt'> & { createdAt?: number }
  ): Promise<LocalMediaRecord> {
    const db = await DatabaseManager.getDatabase();
    const now = Date.now();
    const createdAt = record.createdAt || now;

    await db.runAsync(
      `INSERT OR REPLACE INTO media (
        id, message_id, original_name, file_path, mime_type, file_size,
        media_category, checksum_sha256, cloud_asset_id, backup_status,
        sender_name, source_app_name, created_at, updated_at,
        thumbnail_path, conversation_title
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      record.id,
      record.messageId || null,
      record.originalName,
      record.filePath,
      record.mimeType,
      record.fileSize,
      record.mediaCategory,
      record.checksumSha256 || null,
      record.cloudAssetId || null,
      record.backupStatus,
      record.senderName || '',
      record.sourceAppName || '',
      createdAt,
      now,
      record.thumbnailPath || null,
      record.conversationTitle || null
    );

    return { ...record, createdAt, updatedAt: now };
  }

  /** When a message gets its full-size file, drop the smaller inline preview copy. */
  static async removeOtherCopiesForMessage(messageId: string, keepId: string): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(`DELETE FROM media WHERE message_id = ? AND id != ?`, messageId, keepId);
  }

  static async getByCategory(category: string): Promise<LocalMediaRecord[]> {
    return this.getByCategories([category]);
  }

  static async getByCategories(categories: string[]): Promise<LocalMediaRecord[]> {
    const db = await DatabaseManager.getDatabase();
    const placeholders = categories.map(() => '?').join(', ');
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM media WHERE media_category IN (${placeholders}) ORDER BY created_at DESC`,
      ...categories
    );
    return rows.map(mapRowToRecord);
  }

  static async getAll(): Promise<LocalMediaRecord[]> {
    const db = await DatabaseManager.getDatabase();
    const rows = await db.getAllAsync<any>(`SELECT * FROM media ORDER BY created_at DESC`);
    return rows.map(mapRowToRecord);
  }

  static async count(): Promise<number> {
    const db = await DatabaseManager.getDatabase();
    const row = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM media`);
    return row?.n ?? 0;
  }

  static async getById(id: string): Promise<LocalMediaRecord | null> {
    const db = await DatabaseManager.getDatabase();
    const row = await db.getFirstAsync<any>(`SELECT * FROM media WHERE id = ?`, id);
    return row ? mapRowToRecord(row) : null;
  }

  static async delete(id: string): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(`DELETE FROM media WHERE id = ?`, id);
  }

  static async clearAll(): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(`DELETE FROM media`);
  }

  static async updateBackupStatus(
    id: string,
    status: 'pending' | 'uploading' | 'synced' | 'failed' | 'excluded',
    cloudAssetId?: string
  ): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(
      `UPDATE media SET backup_status = ?, cloud_asset_id = COALESCE(?, cloud_asset_id), updated_at = ? WHERE id = ?`,
      status,
      cloudAssetId || null,
      Date.now(),
      id
    );
  }

  static async getStorageStats(): Promise<MediaStorageStats> {
    const all = await this.getAll();
    const stats: MediaStorageStats = {
      totalBytes: 0,
      imageBytes: 0,
      videoBytes: 0,
      documentBytes: 0,
      audioBytes: 0,
      totalCount: all.length,
      categoryCounts: { image: 0, video: 0, document: 0, audio: 0, other: 0 },
    };

    for (const item of all) {
      const size = item.fileSize || 0;
      stats.totalBytes += size;
      if (item.mediaCategory === 'image') {
        stats.imageBytes += size;
        stats.categoryCounts.image++;
      } else if (item.mediaCategory === 'video') {
        stats.videoBytes += size;
        stats.categoryCounts.video++;
      } else if (item.mediaCategory === 'document') {
        stats.documentBytes += size;
        stats.categoryCounts.document++;
      } else if (item.mediaCategory === 'audio' || item.mediaCategory === 'voice_note') {
        stats.audioBytes += size;
        stats.categoryCounts.audio++;
      } else {
        stats.categoryCounts.other++;
      }
    }
    return stats;
  }
}

function mapRowToRecord(row: any): LocalMediaRecord {
  return {
    id: row.id,
    messageId: row.message_id || undefined,
    originalName: row.original_name,
    filePath: row.file_path,
    thumbnailPath: row.thumbnail_path || undefined,
    mimeType: row.mime_type,
    fileSize: row.file_size,
    mediaCategory: row.media_category,
    checksumSha256: row.checksum_sha256 || undefined,
    cloudAssetId: row.cloud_asset_id || undefined,
    backupStatus: row.backup_status,
    senderName: row.sender_name || '',
    sourceAppName: row.source_app_name || '',
    conversationTitle: row.conversation_title || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
