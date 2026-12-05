import { CloudSyncService } from '../src/services/CloudSyncService';
import { MessageRepository } from '../src/repositories/MessageRepository';
import { SyncQueueRepository } from '../src/repositories/SyncQueueRepository';
import { CapturedNotificationEvent } from '../modules/rj-notification-listener';

describe('Mobile CloudSyncService & Offline Queue Drainer Tests', () => {
  beforeEach(() => {
    CloudSyncService.setMockFetcher(undefined);
  });

  it('drains offline sync queue and updates message backup_status to synced', async () => {
    const testEvent: CapturedNotificationEvent = {
      eventId: `sync-service-evt-${Date.now()}`,
      sourcePackage: 'com.whatsapp',
      sourceAppName: 'WhatsApp',
      senderName: 'Sync Tester',
      messageText: 'Testing CloudSyncService offline queue drain',
      messageType: 'text',
      receivedAt: Date.now(),
      capturedAt: Date.now(),
      deletionStatus: 'active',
      isGroupConversation: false,
      captureCompleteness: 'full',
    };

    // Save locally
    expect(await MessageRepository.save(testEvent)).toBe(true);
    expect((await MessageRepository.getById(testEvent.eventId))?.backupStatus).toBe('pending');

    // Confirm queued
    const pendingBefore = await SyncQueueRepository.getPending();
    const queuedItem = pendingBefore.find((p) => p.recordId === testEvent.eventId);
    expect(queuedItem).toBeDefined();

    // Mock successful network sync
    let capturedBody: any = null;
    CloudSyncService.setMockFetcher(async (url: string, options: any) => {
      capturedBody = JSON.parse(options.body);
      return {
        success: true,
        data: { syncedCount: capturedBody.messages.length, duplicateCount: 0 },
      };
    });

    const result = await CloudSyncService.syncNow();
    expect(result.synced).toBeGreaterThanOrEqual(1);

    // Confirm local message backup status updated to synced
    const updatedMsg = await MessageRepository.getById(testEvent.eventId);
    expect(updatedMsg?.backupStatus).toBe('synced');

    // Confirm removed from queue
    const pendingAfter = await SyncQueueRepository.getPending();
    const queueAfterItem = pendingAfter.find((p) => p.recordId === testEvent.eventId);
    expect(queueAfterItem).toBeUndefined();

    // Verify progress tracking
    const progress = CloudSyncService.getProgress();
    expect(progress.isSyncing).toBe(false);
    expect(progress.lastSyncedAt).not.toBeNull();
  });

  it('handles network failure gracefully without crashing and tracks error state', async () => {
    // Enqueue an item
    await SyncQueueRepository.enqueue(`err-evt-${Date.now()}`, 'message', {
      eventId: `err-evt-${Date.now()}`,
      sourcePackage: 'com.whatsapp',
      messageText: 'Error trigger',
    });

    CloudSyncService.setMockFetcher(async () => {
      throw new Error('Connection refused: server offline');
    });

    const result = await CloudSyncService.syncNow();
    expect(result.failed).toBe(1);

    const progress = CloudSyncService.getProgress();
    expect(progress.lastError).toContain('Connection refused');
    expect(progress.isSyncing).toBe(false);
  });
});
