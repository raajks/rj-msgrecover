import { NotificationService } from '../src/services/NotificationService';
import { MessageRepository } from '../src/repositories/MessageRepository';
import { MediaRepository } from '../src/repositories/MediaRepository';
import { CapturedNotificationEvent } from '../modules/rj-notification-listener';
// Same file jest maps 'react-native' to, so this is the fake native store the service drains.
import { nativeStore } from './__mocks__/react-native';

function event(overrides: Partial<CapturedNotificationEvent>): CapturedNotificationEvent {
  return {
    eventId: `evt-${Math.random().toString(36).slice(2)}`,
    sourcePackage: 'com.whatsapp',
    sourceAppName: 'WhatsApp',
    senderName: 'Alex Johnson',
    conversationTitle: 'Alex Johnson',
    messageText: 'Hello',
    messageType: 'text',
    receivedAt: Date.now(),
    capturedAt: Date.now(),
    deletionStatus: 'active',
    isGroupConversation: false,
    captureCompleteness: 'full',
    ...overrides,
  };
}

describe('NotificationService: importing from the native capture store', () => {
  beforeEach(() => {
    nativeStore.reset();
  });

  it('imports captured messages, acknowledges them and notifies subscribers', async () => {
    const e = event({ messageText: 'Hello from WhatsApp Notification!' });
    nativeStore.events.push(e);

    let calls = 0;
    const unsubscribe = NotificationService.subscribe(() => {
      calls++;
    });

    const imported = await NotificationService.importPending();
    unsubscribe();

    expect(imported).toBe(1);
    expect(calls).toBe(1);
    expect(nativeStore.ackedEvents).toContain(e.eventId);

    const saved = await MessageRepository.getById(e.eventId);
    expect(saved?.messageText).toBe('Hello from WhatsApp Notification!');
    expect(saved?.deletionStatus).toBe('active');
  });

  it('does not store the same message twice', async () => {
    const e = event({ messageText: 'only once' });
    expect(await MessageRepository.save(e)).toBe(true);
    expect(await MessageRepository.save(e)).toBe(false);
  });

  it('links a preserved file to its "ðŸ“· Photo" message', async () => {
    const e = event({ messageText: 'ðŸ“· Photo', messageType: 'media', mediaHint: 'image' });
    nativeStore.events.push(e);
    nativeStore.media.push({
      mediaId: 'media-1',
      fileUri: 'file:///data/user/0/app/files/saved_media/images/IMG-1.jpg',
      thumbnailUri: null,
      originalName: 'IMG-1.jpg',
      mimeType: 'image/jpeg',
      category: 'image',
      fileSize: 2048,
      sourcePackage: 'com.whatsapp',
      sourceAppName: 'WhatsApp',
      capturedAt: Date.now(),
      linkedEventId: e.eventId,
      senderName: 'Alex Johnson',
      conversationTitle: 'Alex Johnson',
    });

    await NotificationService.importPending();

    const msg = await MessageRepository.getById(e.eventId);
    expect(msg?.attachmentUri).toContain('IMG-1.jpg');
    expect(msg?.attachmentMimeType).toBe('image/jpeg');
    expect(nativeStore.ackedMedia).toContain('media-1');

    const media = await MediaRepository.getById('media-1');
    expect(media?.messageId).toBe(e.eventId);
    expect(media?.senderName).toBe('Alex Johnson');
  });

  it('marks the original as deleted by sender when a deletion notice arrives', async () => {
    const original = event({ messageText: 'secret plan' });
    await MessageRepository.save(original);

    await MessageRepository.save(
      event({
        messageText: 'This message was deleted',
        deletionStatus: 'deletion_notice',
        deletedTargetId: original.eventId,
      })
    );

    const after = await MessageRepository.getById(original.eventId);
    expect(after?.deletionStatus).toBe('deleted_by_sender');
    // The original text is still there.
    expect(after?.messageText).toBe('secret plan');
  });

  it('still marks the original deleted_by_sender if the deletion notice is imported first', async () => {
    const originalId = `orig-${Date.now()}`;
    await MessageRepository.save(
      event({
        messageText: 'This message was deleted',
        deletionStatus: 'deletion_notice',
        deletedTargetId: originalId,
      })
    );
    await MessageRepository.save(
      event({
        eventId: originalId,
        messageText: 'immediately deleted secret',
      })
    );

    const saved = await MessageRepository.getById(originalId);
    expect(saved?.deletionStatus).toBe('deleted_by_sender');
    expect(saved?.messageText).toBe('immediately deleted secret');
  });

  it('supports multiple independent subscribers cleanly', async () => {
    let sub1Calls = 0;
    let sub2Calls = 0;
    const un1 = NotificationService.subscribe(() => {
      sub1Calls++;
    });
    const un2 = NotificationService.subscribe(() => {
      sub2Calls++;
    });

    nativeStore.events.push(event({ messageText: 'Event 1' }));
    await NotificationService.importPending();
    expect(sub1Calls).toBe(1);
    expect(sub2Calls).toBe(1);

    un1();
    nativeStore.events.push(event({ messageText: 'Event 2' }));
    await NotificationService.importPending();
    expect(sub1Calls).toBe(1);
    expect(sub2Calls).toBe(2);
    un2();
  });
});
