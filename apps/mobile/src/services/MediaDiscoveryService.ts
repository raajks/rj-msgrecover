import { MediaRepository, LocalMediaRecord } from '../repositories/MediaRepository';
import { SyncQueueRepository } from '../repositories/SyncQueueRepository';

export class MediaDiscoveryService {
  /**
   * Strictly classifies file into supported media categories
   */
  static determineCategory(
    filename: string,
    mimeType = ''
  ): 'image' | 'video' | 'document' | 'audio' | 'voice_note' | 'other' {
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const mime = mimeType.toLowerCase();

    // Documents
    if (
      ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf'].includes(ext) ||
      mime.includes('pdf') ||
      mime.includes('document') ||
      mime.includes('spreadsheet') ||
      mime.includes('presentation')
    ) {
      return 'document';
    }

    // Images
    if (
      ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg'].includes(ext) ||
      mime.startsWith('image/')
    ) {
      return 'image';
    }

    // Videos
    if (
      ['mp4', 'mkv', '3gp', 'webm', 'mov', 'avi', 'flv'].includes(ext) ||
      mime.startsWith('video/')
    ) {
      return 'video';
    }

    // Voice Notes vs Audio
    const isVoiceKeyword =
      /(?:^|[_\-. ])(?:voice|ptt|audioclip|audionote)(?:[_\-. ]|$)/i.test(filename) ||
      filename.toLowerCase().includes('voice_note') ||
      filename.toLowerCase().includes('voice note') ||
      filename.toLowerCase().includes('voice_message') ||
      filename.toLowerCase().includes('ptt_');

    if (isVoiceKeyword) {
      return 'voice_note';
    }

    if (
      ['mp3', 'aac', 'm4a', 'ogg', 'wav', 'opus', 'flac', 'amr'].includes(ext) ||
      mime.startsWith('audio/')
    ) {
      return 'audio';
    }

    return 'other';
  }

  /**
   * Formats raw bytes into human-readable representation
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  /**
   * Formats Unix timestamp to display string
   */
  static formatTimestamp(timestamp: number): string {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    if (isToday) {
      return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /**
   * Registers legitimately discovered media attachment in local SQLite archive
   */
  static async registerAttachment(params: {
    messageId?: string;
    originalName: string;
    filePath: string;
    mimeType: string;
    fileSize: number;
    senderName: string;
    sourceAppName: string;
    checksumSha256?: string;
  }): Promise<LocalMediaRecord> {
    const mediaCategory = this.determineCategory(params.originalName, params.mimeType);
    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const saved = await MediaRepository.save({
      id,
      messageId: params.messageId,
      originalName: params.originalName,
      filePath: params.filePath,
      mimeType: params.mimeType,
      fileSize: params.fileSize,
      mediaCategory,
      checksumSha256: params.checksumSha256 || '0000000000000000000000000000000000000000000000000000000000000000',
      backupStatus: 'pending',
      senderName: params.senderName,
      sourceAppName: params.sourceAppName,
    });

    // Enqueue for cloud synchronization
    await SyncQueueRepository.enqueue(id, 'media', {
      mediaId: id,
      originalName: params.originalName,
      mimeType: params.mimeType,
      fileSize: params.fileSize,
      mediaCategory,
      checksumSha256: params.checksumSha256,
      messageId: params.messageId,
    });

    return saved;
  }
}
