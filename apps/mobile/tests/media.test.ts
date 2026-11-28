import { MediaRepository, LocalMediaRecord } from '../src/repositories/MediaRepository';
import { MediaDiscoveryService } from '../src/services/MediaDiscoveryService';
import { SyncQueueRepository } from '../src/repositories/SyncQueueRepository';

describe('Media Archive System & File Classification Tests', () => {
  it('correctly determines media category by extension and mime type', () => {
    // Images
    expect(MediaDiscoveryService.determineCategory('vacation_photo.jpg')).toBe('image');
    expect(MediaDiscoveryService.determineCategory('receipt.png', 'image/png')).toBe('image');
    expect(MediaDiscoveryService.determineCategory('sticker.webp')).toBe('image');

    // Videos
    expect(MediaDiscoveryService.determineCategory('screen_rec.mp4')).toBe('video');
    expect(MediaDiscoveryService.determineCategory('clip.mkv', 'video/x-matroska')).toBe('video');

    // Documents
    expect(MediaDiscoveryService.determineCategory('contract.pdf', 'application/pdf')).toBe('document');
    expect(MediaDiscoveryService.determineCategory('report.docx')).toBe('document');
    expect(MediaDiscoveryService.determineCategory('budget.xlsx')).toBe('document');

    // Audio & Voice notes
    expect(MediaDiscoveryService.determineCategory('voice_message_01.ogg')).toBe('voice_note');
    expect(MediaDiscoveryService.determineCategory('song.mp3', 'audio/mpeg')).toBe('audio');
    expect(MediaDiscoveryService.determineCategory('recording.m4a')).toBe('audio');
  });

  it('accurately formats file sizes into human-readable strings', () => {
    expect(MediaDiscoveryService.formatFileSize(0)).toBe('0 B');
    expect(MediaDiscoveryService.formatFileSize(1024)).toBe('1 KB');
    expect(MediaDiscoveryService.formatFileSize(1024 * 1024 * 2.5)).toBe('2.5 MB');
    expect(MediaDiscoveryService.formatFileSize(1024 * 1024 * 1024 * 1.2)).toBe('1.2 GB');
  });

  it('registers and persists accessible media attachment in SQLite archive', async () => {
    const saved = await MediaDiscoveryService.registerAttachment({
      originalName: 'test_invoice_document.pdf',
      filePath: '/storage/emulated/0/Download/test_invoice_document.pdf',
      mimeType: 'application/pdf',
      fileSize: 1024 * 500, // 500 KB
      senderName: 'Accounting Dept',
      sourceAppName: 'Telegram',
      checksumSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    });

    expect(saved.id).toBeDefined();
    expect(saved.mediaCategory).toBe('document');
    expect(saved.backupStatus).toBe('pending');

    // Verify retrieval by category
    const docs = await MediaRepository.getByCategory('document');
    expect(docs.length).toBeGreaterThanOrEqual(1);
    const found = docs.find((d) => d.id === saved.id);
    expect(found).toBeDefined();
    expect(found?.originalName).toBe('test_invoice_document.pdf');
    expect(found?.senderName).toBe('Accounting Dept');

    // Verify automatically enqueued to sync queue
    const pendingQueue = await SyncQueueRepository.getPending();
    const queuedMedia = pendingQueue.find((q) => q.recordId === saved.id);
    expect(queuedMedia).toBeDefined();
    expect(queuedMedia?.recordType).toBe('media');
  });

  it('updates backup status and cloud asset ID upon cloud sync', async () => {
    const saved = await MediaDiscoveryService.registerAttachment({
      originalName: 'test_photo.jpg',
      filePath: '/storage/emulated/0/Pictures/test_photo.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024 * 1024 * 1.5, // 1.5 MB
      senderName: 'Friend',
      sourceAppName: 'WhatsApp',
    });

    const cloudAssetId = 'rj_msgrecover/users/123/media/test_photo_cloud';
    await MediaRepository.updateBackupStatus(saved.id, 'synced', cloudAssetId);

    const updated = await MediaRepository.getById(saved.id);
    expect(updated?.backupStatus).toBe('synced');
    expect(updated?.cloudAssetId).toBe(cloudAssetId);
  });

  it('calculates storage statistics across media categories', async () => {
    const stats = await MediaRepository.getStorageStats();
    expect(stats.totalCount).toBeGreaterThanOrEqual(2);
    expect(stats.totalBytes).toBeGreaterThan(0);
    expect(stats.categoryCounts.document).toBeGreaterThanOrEqual(1);
    expect(stats.categoryCounts.image).toBeGreaterThanOrEqual(1);
  });

  it('deletes media record from local archive cleanly', async () => {
    const saved = await MediaDiscoveryService.registerAttachment({
      originalName: 'to_be_deleted.mp4',
      filePath: '/storage/emulated/0/Movies/to_be_deleted.mp4',
      mimeType: 'video/mp4',
      fileSize: 1024 * 1024 * 5,
      senderName: 'Video Sender',
      sourceAppName: 'Signal',
    });

    expect(await MediaRepository.getById(saved.id)).not.toBeNull();
    await MediaRepository.delete(saved.id);
    expect(await MediaRepository.getById(saved.id)).toBeNull();
  });
});
