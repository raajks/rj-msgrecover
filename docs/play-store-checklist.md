# Google Play Store Compliance Checklist – RJ MsgRecover

## 1. User Data & Privacy Policy
- [x] Comprehensive, publicly accessible Privacy Policy prepared (`docs/privacy-policy.md`).
- [x] Clear Prominent In-App Disclosure displayed before requesting `NotificationListenerService` access (`docs/play-store-listing.md`).
- [x] Explicit consent logging implemented in database (`ConsentLog.ts` & `/api/v1/privacy/consent`).
- [x] In-app automated account deletion mechanism implemented (`DELETE /api/v1/privacy/account` & `apps/mobile/app/settings/privacy.tsx`).
- [x] Machine-readable personal archive data export implemented (`GET /api/v1/privacy/export`).

## 2. Permission Declarations & Justifications
- [x] `BIND_NOTIFICATION_LISTENER_SERVICE`: Justified as the primary core feature of the personal notification archive.
- [x] No broad storage permissions requested; scoped storage and user-selected accessible files only.
- [x] No Accessibility Service requested.
- [x] No Device Administrator permissions requested.
- [x] `POST_NOTIFICATIONS`: Declared for background sync telemetry and backup status.

## 3. Play Store Policy & Branding Constraints
- [x] Clear product description: "Personal Message & Media Archive".
- [x] No deceptive claims: Does NOT claim to "hack", "decrypt WhatsApp databases", or "recover all sender-deleted chats".
- [x] No unauthorized use of WhatsApp, Telegram, or Meta trademark logos as application icons.
- [x] Transparent disclaimer on splash screen and onboarding screens.
- [x] Accurate notification removal handling (`notification_dismissed_by_user` vs sender deletion).

## 4. Technical Release Readiness
- [x] EAS Build configuration prepared (`apps/mobile/eas.json`) for Android App Bundle (`.aab`) production distribution.
- [x] ProGuard / R8 keep rules configured (`apps/mobile/android-proguard-rules.pro`).
- [x] 64-bit architecture compliance verified via React Native Expo SDK 52.
- [x] Android Target SDK 34+ compliant (`compileSdkVersion: 34`, `targetSdkVersion: 34`).
- [x] Single-active-device cryptographic binding preventing account sharing abuse.
- [x] Automated test coverage: 32 backend tests and 17 mobile tests passing (49 tests total).
