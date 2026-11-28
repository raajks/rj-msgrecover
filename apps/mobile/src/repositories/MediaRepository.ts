import { DatabaseManager } from '../database/DatabaseManager';

export interface LocalMediaRecord {
  id: string;
  messageId?: string;
  originalName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
  mediaCategory: 'image' | 'video' | 'document' | 'audio' | 'voice_note' | 'other';
  checksumSha256?: string;
  cloudAssetId?: string;
  backupStatus: 'pending' | 'uploading' | 'synced' | 'failed' | 'excluded';
  senderName: string;
  sourceAppName: string;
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
    record: Omit<LocalMediaRecord, 'createdAt' | 'updatedAt'>
  ): Promise<LocalMediaRecord> {
    const db = await DatabaseManager.getDatabase();
    const now = Date.now();

    await db.runAsync(
      `INSERT OR REPLACE INTO media (
        id, message_id, original_name, file_path, mime_type, file_size,
        media_category, checksum_sha256, cloud_asset_id, backup_status,
        sender_name, source_app_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      now,
      now
    );

    return {
      ...record,
      createdAt: now,
      updatedAt: now,
    };
  }

  static async getByCategory(category: string): Promise<LocalMediaRecord[]> {
    const db = await DatabaseManager.getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM media WHERE media_category = ? ORDER BY created_at DESC`,
      category
    );

    return rows.map(this.mapRowToRecord);
  }

  static async getAll(): Promise<LocalMediaRecord[]> {
    const db = await DatabaseManager.getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM media ORDER BY created_at DESC`
    );

    return rows.map(this.mapRowToRecord);
  }

  static async getById(id: string): Promise<LocalMediaRecord | null> {
    const db = await DatabaseManager.getDatabase();
    const row = await db.getFirstAsync<any>(`SELECT * FROM media WHERE id = ?`, id);

    if (!row) return null;
    return this.mapRowToRecord(row);
  }

  static async delete(id: string): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(`DELETE FROM media WHERE id = ?`, id);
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

    let totalBytes = 0;
    let imageBytes = 0;
    let videoBytes = 0;
    let documentBytes = 0;
    let audioBytes = 0;

    const categoryCounts = {
      image: 0,
      video: 0,
      document: 0,
      audio: 0,
      other: 0,
    };

    for (const item of all) {
      totalBytes += item.fileSize;
      if (item.mediaCategory === 'image') {
        imageBytes += item.fileSize;
        categoryCounts.image++;
      } else if (item.mediaCategory === 'video') {
        videoBytes += item.fileSize;
        categoryCounts.video++;
      } else if (item.mediaCategory === 'document') {
        documentBytes += item.fileSize;
        categoryCounts.document++;
      } else if (item.mediaCategory === 'audio' || item.mediaCategory === 'voice_note') {
        audioBytes += item.fileSize;
        categoryCounts.audio++;
      } else {
        categoryCounts.other++;
      }
    }

    return {
      totalBytes,
      imageBytes,
      videoBytes,
      documentBytes,
      audioBytes,
      totalCount: all.length,
      categoryCounts,
    };
  }

  private static mapRowToRecord(row: any): LocalMediaRecord {
    return {
      id: row.id,
      messageId: row.message_id,
      originalName: row.original_name,
      filePath: row.file_path,
      mimeType: row.mime_type,
      fileSize: row.file_size,
      mediaCategory: row.media_category,
      checksumSha256: row.checksum_sha256,
      cloudAssetId: row.cloud_asset_id,
      backupStatus: row.backup_status,
      senderName: row.sender_name || '',
      sourceAppName: row.source_app_name || '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
