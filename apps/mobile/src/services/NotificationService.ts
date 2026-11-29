import {
  RJNotificationListener,
  CapturedNotificationEvent,
} from '../../modules/rj-notification-listener';
import { EmitterSubscription } from 'react-native';
import { MessageRepository } from '../repositories/MessageRepository';
import { CloudSyncService } from './CloudSyncService';

export class NotificationService {
  private static subscribers: Set<(event: CapturedNotificationEvent) => void> = new Set();
  private static activeSubscription: EmitterSubscription | null = null;
  private static removalSubscription: EmitterSubscription | null = null;

  /**
   * Initializes notification capture listeners
   */
  static init(): void {
    if (this.activeSubscription) return;

    this.activeSubscription = RJNotificationListener.addNotificationListener((event) => {
      this.handleIncomingEvent(event);
    });

    this.removalSubscription = RJNotificationListener.addRemovalListener((event) => {
      this.handleRemovalEvent(event);
    });

    // Drain background queue
    RJNotificationListener.drainPendingEvents()
      .then((pending) => {
        if (Array.isArray(pending) && pending.length > 0) {
          for (const evt of pending) {
            this.handleIncomingEvent(evt);
          }
        }
      })
      .catch(() => {});
  }

  static async checkPermission(): Promise<boolean> {
    return RJNotificationListener.isPermissionGranted();
  }

  static async isListenerConnected(): Promise<boolean> {
    return RJNotificationListener.isListenerConnected();
  }

  static async requestPermission(): Promise<boolean> {
    return RJNotificationListener.openPermissionSettings();
  }

  static async getSupportedPackages(): Promise<string[]> {
    return RJNotificationListener.getSupportedPackages();
  }

  static async updateSupportedPackages(packages: string[]): Promise<boolean> {
    return RJNotificationListener.setSupportedPackages(packages);
  }

  static async getWhatsAppStatuses() {
    return RJNotificationListener.getWhatsAppStatuses();
  }

  static async saveStatusToGallery(filePath: string): Promise<string> {
    return RJNotificationListener.saveStatusToGallery(filePath);
  }

  static subscribe(callback: (event: CapturedNotificationEvent) => void): () => void {
    this.subscribers.add(callback);
    return () => {
      this.subscribers.delete(callback);
    };
  }

  private static handleIncomingEvent(event: CapturedNotificationEvent): void {
    // 1. Immediately notify in-memory subscribers & UI state
    this.subscribers.forEach((cb) => {
      try {
        cb(event);
      } catch (err) {
        console.error('Subscriber error handling captured event', err);
      }
    });

    // 2. Persist in background local SQLite and trigger cloud sync
    MessageRepository.save(event)
      .then(() => {
        CloudSyncService.syncNow().catch(() => {});
      })
      .catch((err) => {
        console.error('Failed to persist notification to local database', err);
      });
  }

  private static handleRemovalEvent(event: CapturedNotificationEvent): void {
    this.subscribers.forEach((cb) => {
      try {
        cb(event);
      } catch (err) {
        console.error('Subscriber error handling removal event', err);
      }
    });

    MessageRepository.save(event).catch((err) => {
      console.error('Failed to persist removal event to local database', err);
    });
  }

  /**
   * Safe simulator for automated tests or emulator environments
   */
  static simulateCapturedNotification(mock: Partial<CapturedNotificationEvent>): CapturedNotificationEvent {
    const event: CapturedNotificationEvent = {
      eventId: mock.eventId || `mock-${Date.now()}`,
      sourcePackage: mock.sourcePackage || 'com.whatsapp',
      sourceAppName: mock.sourceAppName || 'WhatsApp',
      senderName: mock.senderName || 'Alex Johnson',
      conversationTitle: mock.conversationTitle,
      messageText: mock.messageText || 'Test simulated message payload',
      messageType: mock.messageType || 'text',
      receivedAt: mock.receivedAt || Date.now(),
      capturedAt: mock.capturedAt || Date.now(),
      deletionStatus: mock.deletionStatus || 'active',
      isGroupConversation: mock.isGroupConversation || false,
      captureCompleteness: mock.captureCompleteness || 'full',
    };

    this.handleIncomingEvent(event);
    return event;
  }
}
