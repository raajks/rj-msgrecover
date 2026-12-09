import { NativeModules, NativeEventEmitter, Platform, EmitterSubscription } from 'react-native';

export type MediaHint = 'image' | 'video' | 'reel' | 'snap' | 'audio' | 'voice' | 'document' | 'attachment';

export type DeletionStatus =
  | 'active'
  | 'deleted_by_sender'
  | 'deletion_notice'
  | 'notification_dismissed_by_user'
  | 'notification_cancelled_by_system';

/** A message captured by the native listener and kept in the native store until imported. */
export interface CapturedNotificationEvent {
  eventId: string;
  sourcePackage: string;
  sourceAppName: string;
  senderName: string;
  conversationTitle?: string | null;
  messageText?: string | null;
  messageType: 'text' | 'media' | 'system';
  receivedAt: number;
  capturedAt: number;
  deletionStatus: DeletionStatus;
  isGroupConversation: boolean;
  captureCompleteness: 'full' | 'partial_text' | 'title_only' | 'metadata_only';
  mediaHint?: MediaHint | null;
  attachmentName?: string | null;
  attachmentUri?: string | null;
  attachmentMimeType?: string | null;
  attachmentSize?: number;
  senderAvatarUri?: string | null;
  /** When this event is a "This message was deleted" notice: the id of the original message. */
  deletedTargetId?: string | null;
  linkedMediaId?: string | null;
}

/** A file copied out of a chat app's media folder into private storage. */
export interface CapturedMediaFile {
  mediaId: string;
  fileUri: string;
  thumbnailUri?: string | null;
  originalName: string;
  mimeType: string;
  category: 'image' | 'video' | 'audio' | 'voice' | 'document';
  fileSize: number;
  sourcePackage: string;
  sourceAppName: string;
  capturedAt: number;
  linkedEventId?: string | null;
  senderName?: string | null;
  conversationTitle?: string | null;
}

export interface CaptureHealth {
  notificationAccess: boolean;
  listenerConnected: boolean;
  storageAccess: boolean;
  batteryUnrestricted: boolean;
  pendingEvents: number;
  pendingMedia: number;
}

export interface WhatsAppStatusItem {
  id: string;
  uri: string;
  thumbnailUri?: string | null;
  fileName: string;
  type: 'image' | 'video';
  timestamp: number;
  size: number;
}

const Native = NativeModules.RJNotificationModule as Record<string, (...args: any[]) => Promise<any>> | undefined;
const isAndroid = Platform.OS === 'android' && !!Native;

let eventEmitter: NativeEventEmitter | null = null;
try {
  if (isAndroid) eventEmitter = new NativeEventEmitter(NativeModules.RJNotificationModule);
} catch (e) {
  console.warn('Could not initialize NativeEventEmitter for RJNotificationModule:', e);
}

function call<T>(method: string, fallback: T, ...args: any[]): Promise<T> {
  if (!isAndroid || typeof Native![method] !== 'function') return Promise.resolve(fallback);
  return Native![method](...args) as Promise<T>;
}

export const RJNotificationListener = {
  isAvailable: isAndroid,

  // ---- permissions & health
  isPermissionGranted: () => call<boolean>('isPermissionGranted', false),
  isListenerConnected: () => call<boolean>('isListenerConnected', false),
  ensureListenerBound: () => call<boolean>('ensureListenerBound', false),
  openPermissionSettings: () => call<boolean>('openPermissionSettings', false),
  hasStorageAccess: () => call<boolean>('hasStorageAccess', false),
  openStorageAccessSettings: () => call<boolean>('openStorageAccessSettings', false),
  isBatteryOptimizationIgnored: () => call<boolean>('isBatteryOptimizationIgnored', true),
  openBatteryOptimizationSettings: () => call<boolean>('openBatteryOptimizationSettings', false),
  openAppDetails: () => call<boolean>('openAppDetails', false),
  getCaptureHealth: () =>
    call<CaptureHealth>('getCaptureHealth', {
      notificationAccess: false,
      listenerConnected: false,
      storageAccess: false,
      batteryUnrestricted: true,
      pendingEvents: 0,
      pendingMedia: 0,
    }),

  // ---- supported apps
  getSupportedPackages: () => call<string[]>('getSupportedPackages', []),
  setSupportedPackages: (packages: string[]) => call<boolean>('setSupportedPackages', false, packages),

  // ---- captured data
  drainPendingEvents: () => call<CapturedNotificationEvent[]>('drainPendingEvents', []),
  ackEvents: (ids: string[]) => call<boolean>('ackEvents', true, ids),
  drainCapturedMedia: () => call<CapturedMediaFile[]>('drainCapturedMedia', []),
  ackMedia: (ids: string[]) => call<boolean>('ackMedia', true, ids),
  scanMediaNow: () => call<boolean>('scanMediaNow', false),

  // ---- files & media playback
  openFile: (path: string, mimeType?: string | null) => call<boolean>('openFile', false, path, mimeType ?? null),
  playVideoInApp: (path: string, title?: string | null) => call<boolean>('playVideoInApp', false, path, title ?? null),
  openExternalApp: (packageName: string, deepLinkUrl?: string | null) =>
    call<boolean>('openExternalApp', false, packageName, deepLinkUrl ?? null),
  shareFile: (path: string, mimeType?: string | null) => call<boolean>('shareFile', false, path, mimeType ?? null),
  saveToDownloads: (path: string, displayName?: string | null, mimeType?: string | null) =>
    call<string>('saveToDownloads', '', path, displayName ?? null, mimeType ?? null),

  // ---- WhatsApp status
  getWhatsAppStatuses: () => call<WhatsAppStatusItem[]>('getWhatsAppStatuses', []),
  saveStatusToGallery: (filePath: string) => call<string>('saveStatusToGallery', '', filePath),

  /** Fired (without payload) whenever new messages or files are waiting in the native store. */
  addStoreChangedListener(listener: () => void): EmitterSubscription | null {
    if (!eventEmitter) return null;
    try {
      return eventEmitter.addListener('onCaptureStoreChanged', listener);
    } catch (err) {
      console.warn('Failed to register capture listener:', err);
      return null;
    }
  },
};
