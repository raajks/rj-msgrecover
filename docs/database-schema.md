# Database Schema Documentation – RJ MsgRecover

## MongoDB Atlas Collections

### 1. `users`
- `_id`: ObjectId
- `name`: String (2-100 chars)
- `email`: String (Unique, Indexed)
- `passwordHash`: String (Argon2id)
- `status`: Enum (`active`, `suspended`, `pending_deletion`)
- `preferences`: Subdocument (theme, wifiOnlyBackup, autoSyncMedia, supportedPackages, retentionDays)
- `createdAt`, `updatedAt`: Date

### 2. `devices`
- `_id`: ObjectId
- `userId`: ObjectId (Ref: User, Indexed)
- `deviceName`: String
- `platform`: Enum (`android`, `ios`, `other`)
- `deviceFingerprint`: String
- `devicePublicKey`: String (PEM/Base64)
- `authorizationStatus`: Enum (`pending_authorization`, `authorized`, `revoked`, `inactive`)
- `appVersion`: String
- `osVersion`: String
- `registeredAt`, `lastSeenAt`: Date
- *Compound Index:* `{ userId: 1, deviceFingerprint: 1 }` (unique)
- *Compound Index:* `{ userId: 1, authorizationStatus: 1 }`

### 3. `messages`
- `_id`: ObjectId
- `userId`: ObjectId (Ref: User, Indexed)
- `deviceId`: ObjectId (Ref: Device)
- `eventId`: String (Client UUID for idempotency, Indexed)
- `sourcePackage`: String (Indexed)
- `sourceAppName`: String
- `senderName`: String (Indexed)
- `conversationTitle`: String
- `messageText`: String
- `messageType`: Enum (`text`, `media`, `system`, `call_log`)
- `receivedAt`: Date (Indexed)
- `capturedAt`: Date
- `deletionStatus`: Enum (`active`, `notification_dismissed_by_user`, `notification_cancelled_by_system`, `removed_from_shade`, `unknown`)
- `isGroupConversation`: Boolean
- `mediaIds`: Array of ObjectId (Ref: Media)
- `backupStatus`: Enum (`pending`, `uploading`, `synced`, `failed`, `excluded`)
- `captureCompleteness`: Enum (`full`, `partial_text`, `title_only`, `metadata_only`)
- `isFavorite`: Boolean
- *Compound Index:* `{ userId: 1, eventId: 1 }` (unique)
- *Compound Index:* `{ userId: 1, receivedAt: -1 }`

### 4. `media`
- `_id`: ObjectId
- `userId`: ObjectId (Ref: User, Indexed)
- `deviceId`: ObjectId (Ref: Device)
- `messageId`: ObjectId (Ref: Message, Optional)
- `originalName`: String
- `mimeType`: String
- `fileSize`: Number (Bytes)
- `mediaCategory`: Enum (`image`, `video`, `document`, `audio`, `voice_note`, `other`)
- `cloudAssetId`: String (Cloudinary public_id)
- `resourceType`: Enum (`image`, `raw`, `video`)
- `encryptionMetadata`: Subdocument (algorithm, iv, authTag, keyDerivationSalt)
- `backupStatus`: Enum (`pending`, `uploading`, `synced`, `failed`, `excluded`)
- `checksumSha256`: String (Indexed)
- *Compound Index:* `{ userId: 1, mediaCategory: 1, createdAt: -1 }`

### 5. `synclogs`
- `_id`: ObjectId
- `userId`: ObjectId (Ref: User)
- `deviceId`: ObjectId (Ref: Device)
- `recordId`: String
- `syncType`: Enum (`message`, `media`, `preference`, `consent`)
- `status`: Enum (`queued`, `in_progress`, `completed`, `failed`)
- `retryCount`: Number
- `lastAttemptAt`, `completedAt`: Date
- `errorCode`, `errorMessage`: String

### 6. `consentlogs`
- `_id`: ObjectId
- `userId`: ObjectId (Ref: User)
- `deviceId`: ObjectId (Ref: Device)
- `consentVersion`: String
- `disclosureVersion`: String
- `notificationAccessGranted`: Boolean
- `cloudBackupAccepted`: Boolean
- `mediaAccessGranted`: Boolean
- `acceptedAt`: Date
- `revokedAt`: Date
