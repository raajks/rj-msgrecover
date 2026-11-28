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

const eventEmitter = NativeModules.RJNotificationModule
  ? new NativeEventEmitter(NativeModules.RJNotificationModule)
  : null;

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

  addNotificationListener(
    listener: (event: CapturedNotificationEvent) => void
  ): EmitterSubscription | null {
    if (!eventEmitter) return null;
    return eventEmitter.addListener('onNotificationCaptured', listener);
  },

  addRemovalListener(
    listener: (event: CapturedNotificationEvent) => void
  ): EmitterSubscription | null {
    if (!eventEmitter) return null;
    return eventEmitter.addListener('onNotificationRemoved', listener);
  },
};
