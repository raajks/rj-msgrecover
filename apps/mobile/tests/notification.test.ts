import { NotificationService } from '../src/services/NotificationService';
import { CapturedNotificationEvent } from '../modules/rj-notification-listener';

describe('Notification Service & Capture Logic Tests', () => {
  beforeEach(() => {
    NotificationService.init();
  });

  it('correctly dispatches captured incoming notification events to subscribers', (done) => {
    const unsubscribe = NotificationService.subscribe((event: CapturedNotificationEvent) => {
      expect(event.eventId).toBeDefined();
      expect(event.sourcePackage).toBe('com.whatsapp');
      expect(event.sourceAppName).toBe('WhatsApp');
      expect(event.senderName).toBe('Alex Johnson');
      expect(event.messageText).toBe('Hello from WhatsApp Notification!');
      expect(event.deletionStatus).toBe('active');
      unsubscribe();
      done();
    });

    NotificationService.simulateCapturedNotification({
      sourcePackage: 'com.whatsapp',
      sourceAppName: 'WhatsApp',
      senderName: 'Alex Johnson',
      messageText: 'Hello from WhatsApp Notification!',
    });
  });

  it('correctly handles notification removal without falsely claiming sender deletion', (done) => {
    const unsubscribe = NotificationService.subscribe((event: CapturedNotificationEvent) => {
      // Must categorize as user dismissal or system cancellation, NOT sender deletion
      expect(event.deletionStatus).toBe('notification_dismissed_by_user');
      expect(event.deletionStatus).not.toBe('sender_deleted');
      unsubscribe();
      done();
    });

    NotificationService.simulateCapturedNotification({
      sourcePackage: 'org.telegram.messenger',
      sourceAppName: 'Telegram',
      deletionStatus: 'notification_dismissed_by_user',
      messageText: 'Notification removed from shade (Reason: 2)',
    });
  });

  it('supports multiple independent subscribers cleanly', () => {
    let sub1Calls = 0;
    let sub2Calls = 0;

    const un按1 = NotificationService.subscribe(() => { sub1Calls++; });
    const un按2 = NotificationService.subscribe(() => { sub2Calls++; });

    NotificationService.simulateCapturedNotification({ messageText: 'Event 1' });
    expect(sub1Calls).toBe(1);
    expect(sub2Calls).toBe(1);

    un按1();
    NotificationService.simulateCapturedNotification({ messageText: 'Event 2' });
    expect(sub1Calls).toBe(1);
    expect(sub2Calls).toBe(2);

    un按2();
  });
});
