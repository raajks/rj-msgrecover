/**
 * @file index.ts
 * @description Central export for @rj-msgrecover/shared-types
 */

// ---------------------------------------------------------------------------
// Common & API Response Envelopes
// ---------------------------------------------------------------------------

export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
  timestamp: string;
}

export interface ApiPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiPaginatedResponse<T> {
  success: true;
  message?: string;
  data: T[];
  pagination: ApiPaginationMeta;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  timestamp: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

// ---------------------------------------------------------------------------
// Authentication & User Models
// ---------------------------------------------------------------------------

export type UserAccountStatus = 'active' | 'suspended' | 'pending_deletion';

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  wifiOnlyBackup: boolean;
  autoSyncMedia: boolean;
  supportedPackages: string[];
  retentionDays: number;
  biometricLockEnabled: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  status: UserAccountStatus;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthResponseData {
  user: UserProfile;
  tokens: AuthTokens;
}

// ---------------------------------------------------------------------------
// Single Device Authorization Models
// ---------------------------------------------------------------------------

export type DeviceAuthorizationStatus =
  | 'pending_authorization'
  | 'authorized'
  | 'revoked'
  | 'inactive';

export interface DeviceRecord {
  id: string;
  userId: string;
  deviceName: string;
  platform: 'android' | 'ios' | 'other';
  deviceFingerprint: string;
  devicePublicKey: string;
  authorizationStatus: DeviceAuthorizationStatus;
  appVersion: string;
  osVersion: string;
  registeredAt: string;
  lastSeenAt: string;
  isCurrentDevice?: boolean;
}

// ---------------------------------------------------------------------------
// Notification & Message Archive Models
// ---------------------------------------------------------------------------

export type DeletionStatus =
  | 'active'
  | 'notification_dismissed_by_user'
  | 'notification_cancelled_by_system'
  | 'removed_from_shade'
  | 'unknown';

export type BackupStatus =
  | 'pending'
  | 'uploading'
  | 'synced'
  | 'failed'
  | 'excluded';

export type CaptureCompletenessStatus =
  | 'full'
  | 'partial_text'
  | 'title_only'
  | 'metadata_only';

export interface MessageRecord {
  id: string;
  userId: string;
  deviceId: string;
  eventId: string; // Unique client-generated UUID for idempotency
  sourcePackage: string; // e.g. com.whatsapp, org.telegram.messenger
  sourceAppName: string; // Display name, e.g. WhatsApp, Telegram
  senderName: string;
  conversationTitle?: string;
  messageText?: string;
  messageType: 'text' | 'media' | 'system' | 'call_log';
  receivedAt: string; // Timestamp from notification post time
  capturedAt: string; // Timestamp when our local listener processed it
  deletionStatus: DeletionStatus;
  isGroupConversation: boolean;
  mediaIds: string[];
  backupStatus: BackupStatus;
  captureCompleteness: CaptureCompletenessStatus;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Media Archive Models
// ---------------------------------------------------------------------------

export type MediaCategory =
  | 'image'
  | 'video'
  | 'document'
  | 'audio'
  | 'voice_note'
  | 'other';

export interface EncryptionMetadata {
  algorithm: 'AES-256-GCM';
  iv: string; // Base64 encoded initialization vector
  authTag: string; // Base64 encoded authentication tag
  keyDerivationSalt: string; // Base64 encoded salt for PBKDF2/Argon2 key derivation
}

export interface MediaRecord {
  id: string;
  userId: string;
  deviceId: string;
  messageId?: string;
  originalName: string;
  mimeType: string;
  fileSize: number; // Bytes
  mediaCategory: MediaCategory;
  localFilePath?: string;
  cloudAssetId?: string; // Cloudinary public_id / asset_id
  resourceType: 'image' | 'raw' | 'video';
  encryptionMetadata?: EncryptionMetadata;
  backupStatus: BackupStatus;
  checksumSha256: string;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Synchronization & Backup Models
// ---------------------------------------------------------------------------

export type SyncType = 'message' | 'media' | 'preference' | 'consent';

export type SyncLogStatus = 'queued' | 'in_progress' | 'completed' | 'failed';

export interface SyncLogRecord {
  id: string;
  userId: string;
  deviceId: string;
  recordId: string;
  syncType: SyncType;
  status: SyncLogStatus;
  retryCount: number;
  lastAttemptAt?: string;
  completedAt?: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface BackupStatusSummary {
  totalMessages: number;
  syncedMessages: number;
  pendingMessages: number;
  totalMedia: number;
  syncedMedia: number;
  pendingMedia: number;
  lastSuccessfulSyncAt?: string;
  health: 'healthy' | 'pending_sync' | 'sync_error' | 'unauthorized';
}

// ---------------------------------------------------------------------------
// Privacy & Consent Models
// ---------------------------------------------------------------------------

export interface ConsentLogRecord {
  id: string;
  userId: string;
  deviceId: string;
  consentVersion: string;
  disclosureVersion: string;
  notificationAccessGranted: boolean;
  cloudBackupAccepted: boolean;
  mediaAccessGranted: boolean;
  acceptedAt: string;
  revokedAt?: string;
}

export interface DataExportSummary {
  userId: string;
  requestedAt: string;
  messageCount: number;
  mediaCount: number;
  devicesCount: number;
  exportArchiveUrl?: string;
  expiresAt?: string;
}
