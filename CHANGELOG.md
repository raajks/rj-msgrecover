# Changelog – RJ MsgRecover

All notable changes to the RJ MsgRecover project will be documented in this file.

## [0.6.0] - Phase 6: Cloud Backup System & Media Management (2026-11-28)

### Added
- **Backend Message Synchronization:**
  - Idempotent batch sync endpoint `POST /api/v1/messages/sync` enforcing single-active-device authorization.
  - Client event UUID deduplication ensuring re-sync operations do not create duplicate records.
  - Message query endpoints (`GET /api/v1/messages`, `GET /api/v1/messages/:id`, `GET /api/v1/messages/stats`, `DELETE /api/v1/messages/:id`).
- **Cloudinary Signed Asset Management:**
  - Direct signed upload endpoint `POST /api/v1/media/upload-signature` keeping API secret strictly on the server.
  - Upload completion endpoint `POST /api/v1/media/complete` linking media to messages and tracking SHA-256 checksums.
  - Authenticated asset delivery `GET /api/v1/media/:id/access` generating short-lived signed viewing URLs.
  - Media listing and asset deletion endpoints (`GET /api/v1/media`, `DELETE /api/v1/media/:id`).
- **Sync Telemetry & Audit Logs:**
  - Status aggregation endpoint `GET /api/v1/sync/status` tracking message and media counts.
  - Client batch sync progress logging `POST /api/v1/sync/log` and query endpoint `GET /api/v1/sync/logs`.
- **Mobile CloudSyncEngine & Offline Queue:**
  - Implemented `CloudSyncService.ts` with batching, network retry, and progress telemetry.
  - Integrated `SyncQueueRepository` and `MessageRepository.updateBackupStatus` to automatically mark items as synced in SQLite upon successful cloud upload.
  - Connected `app/(tabs)/backup.tsx` UI to live SQLite repository stats and `CloudSyncService.syncNow()`.
- **Test Automation:**
  - 11 new automated tests in `apps/backend/tests/sync.test.ts` (26 backend tests passing).
  - 2 new automated tests in `apps/mobile/tests/syncService.test.ts` (11 mobile tests passing).

## [0.5.0] - Phase 5: Local Archive & Encrypted SQLite Storage (2026-11-28)

### Added
- Embedded SQLite storage engine via `expo-sqlite` and `expo-crypto`.
- AES-256-GCM authenticated encryption for message text at rest.
- `MessageRepository` and `SyncQueueRepository` with full CRUD, search, and filtering.
- Automated pipeline connecting native notification capture directly to encrypted SQLite persistence.

## [0.4.0] - Phase 4: Android Native Notification Engine (2026-11-28)

### Added
- Kotlin `NotificationListenerService` (`MsgRecoverNotificationListener`).
- MessagingStyle notification parser extracting sender, group, and title metadata.
- Sliding-window fingerprint deduplication preventing duplicate event capture.
- Accurate notification dismissal event normalization (`notification_dismissed_by_user` vs sender deletion).
- React Native bridge module `RJNotificationModule`.

## [0.3.0] - Phase 3: Backend & Authentication System (2026-11-28)

### Added
- Argon2id password hashing and JWT access/refresh rotation.
- Strict single-active-device authorization module (`/api/v1/devices`).
- User authentication and authorization middleware.
- Full test suite with 15 passing backend unit tests.

## [0.2.0] - Phase 2: Complete Mobile UI Foundation (2026-11-28)

### Added
- Complete design system with dark and light tokens.
- Reusable UI component library (`Button`, `Card`, `Input`, `Badge`, `EmptyState`, `Header`).
- 21 production mobile screens covering Onboarding, Auth, Messages, Media categories, Search, Storage, and Settings.

## [0.1.0] - Phase 1: Foundation (2026-11-28)

### Added
- Monorepo architecture (`apps/mobile`, `apps/backend`, `packages/shared-types`, `docs/`).
- Shared domain types and API envelopes.
- Base Express backend with MongoDB Atlas configuration and health endpoints.
- Base React Native mobile app with Expo Router.
- Full project documentation and legal compliance blueprints.
