import { AppState, EmitterSubscription, NativeEventSubscription, PermissionsAndroid, Platform } from 'react-native';
import {
  RJNotificationListener,
  CapturedMediaFile,
  CaptureHealth,
} from '../../modules/rj-notification-listener';
import { MessageRepository } from '../repositories/MessageRepository';
import { MediaRepository, MediaCategory } from '../repositories/MediaRepository';
import { CloudSyncService } from './CloudSyncService';
import { useAuthStore } from '../store/authStore';

type Listener = () => void;

function toMediaCategory(c: CapturedMediaFile['category']): MediaCategory {
  if (c === 'voice') return 'voice_note';
  if (c === 'image' || c === 'video' || c === 'audio' || c === 'document') return c;
  return 'other';
}

/**
 * Bridges the native capture store into the app database.
 *
 * The Android listener service saves every message and file natively first (works even when
 * this UI is closed). Here we import whatever is waiting: on start-up, when the app returns
 * to the foreground and whenever the native side signals new data.
 */
export class NotificationService {
  private static subscribers = new Set<Listener>();
  private static storeSubscription: EmitterSubscription | null = null;
  private static appStateSubscription: NativeEventSubscription | null = null;
  private static importing = false;
  private static importAgain = false;

  static init(): void {
    if (this.storeSubscription || !RJNotificationListener.isAvailable) {
      this.importPending().catch(() => {});
      return;
    }

    this.storeSubscription = RJNotificationListener.addStoreChangedListener(() => {
      this.importPending().catch(() => {});
    });

    this.appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') this.onForeground();
    });

    this.onForeground();
  }

  private static onForeground(): void {
    RJNotificationListener.ensureListenerBound().catch(() => {});
    RJNotificationListener.scanMediaNow().catch(() => {});
    this.importPending().catch(() => {});
  }

  /** Imports all messages and files waiting in the native store. Safe to call any time. */
  static async importPending(): Promise<number> {
    if (this.importing) {
      this.importAgain = true;
      return 0;
    }
    this.importing = true;
    let total = 0;
    try {
      do {
        this.importAgain = false;
        let batch = 0;

        const events = await RJNotificationListener.drainPendingEvents();
        if (events.length > 0) {
          const done: string[] = [];
          for (const evt of events) {
            try {
              await MessageRepository.save(evt);
              done.push(evt.eventId);
            } catch (err) {
              console.warn('Could not save captured message', err);
            }
          }
          await RJNotificationListener.ackEvents(done);
          batch += done.length;
        }

        const files = await RJNotificationListener.drainCapturedMedia();
        if (files.length > 0) {
          const done: string[] = [];
          for (const f of files) {
            try {
              await this.saveCapturedFile(f);
              done.push(f.mediaId);
            } catch (err) {
              console.warn('Could not save captured file', err);
            }
          }
          await RJNotificationListener.ackMedia(done);
          batch += done.length;
        }

        total += batch;
        // A full batch means more may be waiting.
        if (events.length >= 300 || files.length >= 300) this.importAgain = true;
      } while (this.importAgain);
    } finally {
      this.importing = false;
    }

    if (total > 0) {
      this.emit();
      if (useAuthStore.getState().tokens?.accessToken) {
        CloudSyncService.syncNow().catch(() => {});
      }
    }
    return total;
  }

  private static async saveCapturedFile(f: CapturedMediaFile): Promise<void> {
    let senderName = f.senderName || '';
    let conversationTitle = f.conversationTitle || undefined;

    if (f.linkedEventId) {
      const msg = await MessageRepository.getById(f.linkedEventId);
      if (msg) {
        senderName = senderName || msg.senderName;
        conversationTitle = conversationTitle || msg.conversationTitle;
        await MessageRepository.attachFile(f.linkedEventId, {
          uri: f.fileUri,
          mimeType: f.mimeType,
          name: f.originalName,
          size: f.fileSize,
          thumbnailUri: f.thumbnailUri,
        });
      }
    }

    await MediaRepository.save({
      id: f.mediaId,
      messageId: f.linkedEventId || undefined,
      originalName: f.originalName,
      filePath: f.fileUri,
      thumbnailPath: f.thumbnailUri || undefined,
      mimeType: f.mimeType,
      fileSize: f.fileSize,
      mediaCategory: toMediaCategory(f.category),
      backupStatus: 'pending',
      senderName,
      sourceAppName: f.sourceAppName,
      conversationTitle,
      createdAt: f.capturedAt,
    });

    if (f.linkedEventId) {
      await MediaRepository.removeOtherCopiesForMessage(f.linkedEventId, f.mediaId);
    }
  }

  // ------------------------------------------------------------ permissions

  static async checkPermission(): Promise<boolean> {
    return RJNotificationListener.isPermissionGranted();
  }

  static async isListenerConnected(): Promise<boolean> {
    return RJNotificationListener.isListenerConnected();
  }

  static async requestPermission(): Promise<boolean> {
    return RJNotificationListener.openPermissionSettings();
  }

  static async getHealth(): Promise<CaptureHealth> {
    return RJNotificationListener.getCaptureHealth();
  }

  static async hasStorageAccess(): Promise<boolean> {
    return RJNotificationListener.hasStorageAccess();
  }

  /** Android 11+: opens "All files access". Android 10 and below: runtime permission dialog. */
  static async requestStorageAccess(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    if (Platform.Version >= 30) {
      return RJNotificationListener.openStorageAccessSettings();
    }
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }

  static async requestBatteryUnrestricted(): Promise<boolean> {
    return RJNotificationListener.openBatteryOptimizationSettings();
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

  // ------------------------------------------------------------ UI refresh

  /** Called after new data was imported. Returns an unsubscribe function. */
  static subscribe(callback: Listener): () => void {
    this.subscribers.add(callback);
    return () => {
      this.subscribers.delete(callback);
    };
  }

  private static emit(): void {
    this.subscribers.forEach((cb) => {
      try {
        cb();
      } catch (err) {
        console.error('Subscriber error', err);
      }
    });
  }
}
