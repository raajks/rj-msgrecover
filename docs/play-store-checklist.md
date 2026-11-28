# Google Play Store Compliance Checklist – RJ MsgRecover

## 1. User Data & Privacy Policy
- [x] Comprehensive, publicly accessible Privacy Policy URL prepared (`docs/privacy-policy.md`).
- [x] Clear Prominent In-App Disclosure displayed before requesting `NotificationListenerService` access.
- [x] Explicit consent logging implemented in database (`ConsentLog`).
- [x] In-app account deletion mechanism implemented (`/privacy/delete-account`).

## 2. Permission Declarations & Justifications
- [x] `BIND_NOTIFICATION_LISTENER_SERVICE`: Justified as the primary core feature of the personal notification archive.
- [x] No broad storage permissions requested; scoped storage and user-selected file access only.
- [x] No Accessibility Service requested.
- [x] No Device Administrator permissions requested.

## 3. Play Store Policy & Branding Constraints
- [x] Clear product description: "Personal Message & Media Archive".
- [x] No deceptive claims: Does NOT claim to "hack", "decrypt WhatsApp databases", or "recover all sender-deleted chats".
- [x] No unauthorized use of WhatsApp, Telegram, or Meta trademark logos as application icons.
- [x] Transparent disclaimer on splash screen and onboarding screens.

## 4. Technical Release Readiness
- [ ] Production keystore generated and securely archived.
- [ ] ProGuard / R8 minification rules configured.
- [ ] 64-bit architecture compliance verified.
- [ ] Android Target SDK 34+ compliant.
- [ ] Android App Bundle (.aab) signed and ready.
