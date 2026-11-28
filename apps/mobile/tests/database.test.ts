import { LocalEncryptionService } from '../src/database/encryption';
import { MessageRepository } from '../src/repositories/MessageRepository';
import { SyncQueueRepository } from '../src/repositories/SyncQueueRepository';
import { CapturedNotificationEvent } from '../modules/rj-notification-listener';

describe('Local Archive Database & Encryption Tests', () => {
  it('encrypts plaintext with AES-256-GCM format and decrypts accurately', () => {
    const rawMessage = 'Secret confidential message text 12345';
    const encrypted = LocalEncryptionService.encrypt(rawMessage);

    expect(encrypted).not.toBe(rawMessage);
    expect(encrypted).toContain('"alg":"AES-256-GCM"');

    const decrypted = LocalEncryptionService.decrypt(encrypted);
    expect(decrypted).toBe(rawMessage);
  });

  it('saves captured notification event and retrieves decrypted content', async () => {
    const testEvent: CapturedNotificationEvent = {
      eventId: `test-evt-${Date.now()}`,
      sourcePackage: 'com.whatsapp',
      sourceAppName: 'WhatsApp',
      senderName: 'Test Sender',
      messageText: 'Hello from local encrypted SQLite!',
      messageType: 'text',
      receivedAt: Date.now(),
      capturedAt: Date.now(),
      deletionStatus: 'active',
      isGroupConversation: false,
      captureCompleteness: 'full',
    };

    const saved = await MessageRepository.save(testEvent);
    expect(saved.id).toBe(testEvent.eventId);
    expect(saved.messageText).toBe(testEvent.messageText);

    // Retrieve by ID
    const retrieved = await MessageRepository.getById(testEvent.eventId);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.senderName).toBe('Test Sender');
    expect(retrieved?.messageText).toBe('Hello from local encrypted SQLite!');
  });

  it('filters messages by application package and search keyword', async () => {
    const messages = await MessageRepository.getAll({
      sourcePackage: 'WhatsApp',
      searchQuery: 'Hello',
    });

    expect(messages.length).toBeGreaterThanOrEqual(1);
    expect(messages[0].sourceAppName).toBe('WhatsApp');
  });

  it('toggles favorite status on a message record', async () => {
    const testEvent: CapturedNotificationEvent = {
      eventId: `fav-evt-${Date.now()}`,
      sourcePackage: 'org.telegram.messenger',
      sourceAppName: 'Telegram',
      senderName: 'Fav Sender',
      messageText: 'Important note to favorite',
      messageType: 'text',
      receivedAt: Date.now(),
      capturedAt: Date.now(),
      deletionStatus: 'active',
      isGroupConversation: false,
      captureCompleteness: 'full',
    };

    await MessageRepository.save(testEvent);

    const isFavNow = await MessageRepository.toggleFavorite(testEvent.eventId);
    expect(isFavNow).toBe(true);

    const isFavAfter = await MessageRepository.toggleFavorite(testEvent.eventId);
    expect(isFavAfter).toBe(false);
  });

  it('deletes message from local database cleanly', async () => {
    const testEvent: CapturedNotificationEvent = {
      eventId: `del-evt-${Date.now()}`,
      sourcePackage: 'com.facebook.orca',
      sourceAppName: 'Messenger',
      senderName: 'Delete Me',
      messageText: 'Ephemeral message to delete',
      messageType: 'text',
      receivedAt: Date.now(),
      capturedAt: Date.now(),
      deletionStatus: 'active',
      isGroupConversation: false,
      captureCompleteness: 'full',
    };

    await MessageRepository.save(testEvent);
    expect(await MessageRepository.getById(testEvent.eventId)).not.toBeNull();

    await MessageRepository.delete(testEvent.eventId);
    expect(await MessageRepository.getById(testEvent.eventId)).toBeNull();
  });

  it('automatically enqueues saved message to SyncQueueRepository', async () => {
    const pendingJobs = await SyncQueueRepository.getPending();
    expect(pendingJobs.length).toBeGreaterThanOrEqual(1);
    expect(pendingJobs[0].recordType).toBe('message');
  });
});
