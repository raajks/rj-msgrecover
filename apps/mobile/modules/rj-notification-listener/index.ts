import { NativeModules, NativeEventEmitter, Platform, EmitterSubscription } from 'react-native';

export interface CapturedNotificationEvent {
  eventId: string;
  sourcePackage: string;
  sourceAppName: string;
  senderName: string;
  conversationTitle?: string;
  messageText?: string;
  messageType: 'text' | 'media' | 'system';
  receivedAt: number;
  capturedAt: number;
  deletionStatus: 'active' | 'notification_dismissed_by_user' | 'notification_cancelled_by_system';
  isGroupConversation: boolean;
  captureCompleteness: 'full' | 'partial_text' | 'title_only' | 'metadata_only';
  attachmentUri?: string;
  attachmentMimeType?: string;
}

export interface WhatsAppStatusItem {
  id: string;
  uri: string;
  fileName: string;
  type: 'image' | 'video';
  timestamp: number;
  size: number;
}

const LINKING_ERROR =
  `The package 'rj-notification-listener' doesn't seem to be linked. Make sure: \n\n` +
  Platform.select({ ios: "- You are not running on iOS (Android only)\n", default: '' }) +
  '- You rebuilt the app after installing the module\n' +
  '- You are not using Expo Go, but an Expo development client\n';

const RJNotificationNativeModule = NativeModules.RJNotificationModule
  ? NativeModules.RJNotificationModule
  : new Proxy(
      {},
      {
        get() {
          return () => {
            // Safe fallback in development / web
            return Promise.resolve(false);
          };
        },
      }
    );

let eventEmitter: NativeEventEmitter | null = null;
try {
  if (NativeModules.RJNotificationModule) {
    eventEmitter = new NativeEventEmitter(NativeModules.RJNotificationModule);
  }
} catch (e) {
  console.warn('Could not initialize NativeEventEmitter for RJNotificationModule:', e);
}

export const RJNotificationListener = {
  isPermissionGranted(): Promise<boolean> {
    if (Platform.OS !== 'android') return Promise.resolve(false);
    return RJNotificationNativeModule.isPermissionGranted();
  },

  isListenerConnected(): Promise<boolean> {
    if (Platform.OS !== 'android') return Promise.resolve(false);
    return RJNotificationNativeModule.isListenerConnected();
  },

  openPermissionSettings(): Promise<boolean> {
    if (Platform.OS !== 'android') return Promise.resolve(false);
    return RJNotificationNativeModule.openPermissionSettings();
  },

  getSupportedPackages(): Promise<string[]> {
    if (Platform.OS !== 'android') return Promise.resolve([]);
    return RJNotificationNativeModule.getSupportedPackages();
  },

  setSupportedPackages(packages: string[]): Promise<boolean> {
    if (Platform.OS !== 'android') return Promise.resolve(false);
    return RJNotificationNativeModule.setSupportedPackages(packages);
  },

  drainPendingEvents(): Promise<CapturedNotificationEvent[]> {
    if (Platform.OS !== 'android' || !RJNotificationNativeModule.drainPendingEvents) {
      return Promise.resolve([]);
    }
    return RJNotificationNativeModule.drainPendingEvents();
  },

  getWhatsAppStatuses(): Promise<WhatsAppStatusItem[]> {
    if (Platform.OS !== 'android' || !RJNotificationNativeModule.getWhatsAppStatuses) {
      return Promise.resolve([]);
    }
    return RJNotificationNativeModule.getWhatsAppStatuses();
  },

  saveStatusToGallery(filePath: string): Promise<string> {
    if (Platform.OS !== 'android' || !RJNotificationNativeModule.saveStatusToGallery) {
      return Promise.resolve('');
    }
    return RJNotificationNativeModule.saveStatusToGallery(filePath);
  },

  addNotificationListener(
    listener: (event: CapturedNotificationEvent) => void
  ): EmitterSubscription | null {
    if (!eventEmitter) return null;
    try {
      return eventEmitter.addListener('onNotificationCaptured', listener);
    } catch (err) {
      console.warn('Failed to register notification captured listener:', err);
      return null;
    }
  },

  addRemovalListener(
    listener: (event: CapturedNotificationEvent) => void
  ): EmitterSubscription | null {
    if (!eventEmitter) return null;
    try {
      return eventEmitter.addListener('onNotificationRemoved', listener);
    } catch (err) {
      console.warn('Failed to register notification removal listener:', err);
      return null;
    }
  },
};
