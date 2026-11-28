# Changelog – RJ MsgRecover

All notable changes to the RJ MsgRecover project will be documented in this file.

## [1.0.0] - Phase 9: Production Preparation & Google Play Readiness (2026-11-28)

### Added
- **EAS Build Configuration (`apps/mobile/eas.json`):**
  - Production, preview, and development build profiles configured for Android App Bundle (`.aab`) and APK generation.
- **Android ProGuard & R8 Optimization Rules (`apps/mobile/android-proguard-rules.pro`):**
  - Keep rules preserving `NotificationListenerService`, native Kotlin bridge modules, WorkManager workers, BroadcastReceivers, and Keystore crypto primitives.
- **Render Backend Cloud Deployment Blueprint (`render.yaml`):**
  - Infrastructure-as-code specification for automated build, health check probes (`/api/v1/health`), and environment variable management.
- **Google Play Store Listing & Data Safety Documentation (`docs/play-store-listing.md`):**
  - Compliant store metadata, short and full descriptions, prominent in-app disclosure text, and complete Data Safety declaration matrix.
  - Verification of Scoped Storage, zero Accessibility Service usage, and legal disclaimers.
- **Full Checklist & Guide Finalization:**
  - Fully checked off [play-store-checklist.md](file:///c:/xampp/htdocs/Project/rj-msgrecover/docs/play-store-checklist.md).
  - Updated [installation-guide.md](file:///c:/xampp/htdocs/Project/rj-msgrecover/docs/installation-guide.md) with production build commands.
- **Quality Assurance Verification:**
  - 49 passing automated tests across the monorepo (32 backend integration tests, 17 mobile unit tests).
  - 100% strict TypeScript compilation with zero errors across all workspaces.

## [0.8.0] - Phase 8: Security, Privacy & Consent Auditing (2026-11-28)

### Added
- **Backend Privacy & Consent Architecture (`/api/v1/privacy`):**
  - Explicit consent logging endpoint `POST /api/v1/privacy/consent` enforcing authorized device context and tracking policy/disclosure versions.
  - Consent audit trail retrieval endpoint `GET /api/v1/privacy/consent/history`.
  - Data summary endpoint `GET /api/v1/privacy/summary` providing accurate inventory of stored messages, media, and devices.
  - Machine-readable personal archive export endpoint `GET /api/v1/privacy/export` fulfilling GDPR Article 20 & CCPA data portability requirements.
  - Irreversible account deletion endpoint `DELETE /api/v1/privacy/account` fulfilling Google Play Account Deletion requirements: cascades deletion to Cloudinary assets, MongoDB messages, media records, device records, sync logs, consent logs, and user profile.
- **Mobile Privacy Service & Settings Wiring:**
  - Implemented `PrivacyService.ts` for consent audit recording, data export, and account deletion.
  - Connected `apps/mobile/app/settings/privacy.tsx` to live export and deletion flows.
  - Connected `apps/mobile/app/settings/account.tsx` to live authenticated user state from `useAuthStore` with clean session termination.
- **Test Automation:**
  - 6 new automated tests in `apps/backend/tests/privacy.test.ts` (32 backend tests passing, 49 total tests passing across monorepo).

## [0.7.0] - Phase 7: Media Archive System & Viewers (2026-11-28)

### Added
- **SQLite Media Database Schema:**
  - Extended SQLite schema with `CREATE_MEDIA_TABLE` and indexed columns for `media_category` and `backup_status`.
- **Mobile Media Repository (`MediaRepository.ts`):**
  - Full CRUD operations for local media archives: `save`, `getByCategory`, `getAll`, `getById`, `delete`, and `updateBackupStatus`.
  - Storage telemetry calculation via `getStorageStats()` aggregating total bytes and category breakdowns (images, videos, documents, audio).
- **Media Discovery & Classification Engine (`MediaDiscoveryService.ts`):**
  - Precise categorization based on MIME types and extensions (Images, Videos, Documents, Audio, Voice Notes).
  - Clean keyword boundary matching preventing false positives (e.g., distinguishing "invoice" from "voice").
  - Automated cloud upload queue enqueueing via `SyncQueueRepository`.
- **Live Media Category Viewer Screens:**
  - `apps/mobile/app/media/images.tsx` wired to live SQLite repository with EmptyState, pull-to-refresh, file size, sender, app label, and delete actions.
  - `apps/mobile/app/media/videos.tsx` wired to live video repository records.
  - `apps/mobile/app/media/documents.tsx` displaying extension badges (PDF, DOCX, XLSX, etc.) and file metadata.
  - `apps/mobile/app/media/audio.tsx` supporting audio clips and voice notes.
- **Storage Management Screen (`app/settings/storage.tsx`):**
  - Wired live SQLite storage breakdown: database size, images, videos, documents, audio, and cache.
  - Retention policy selection and cache clearing functionality.
- **Test Automation:**
  - 6 new automated tests in `apps/mobile/tests/media.test.ts` (17 mobile tests passing).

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
