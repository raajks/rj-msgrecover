# Google Play Store Listing & Data Safety Specification – RJ MsgRecover

---

## 1. Store Listing Metadata

| Field | Content | Character Limit |
| :--- | :--- | :--- |
| **App Title** | RJ MsgRecover – Message Archive | Max 30 chars |
| **Short Description** | Your personal message archive with encrypted notification capture & cloud backup. | Max 80 chars |
| **Category** | Tools / Productivity | N/A |
| **Content Rating** | Everyone (PEGI 3) | N/A |
| **Target Audience** | Ages 18+ (Device owners managing personal records) | N/A |
| **Support Email** | support@rjmsgrecover.com | N/A |
| **Privacy Policy URL** | `https://rjmsgrecover.com/privacy-policy` | Mandatory |
| **Account Deletion URL**| `https://api.rjmsgrecover.com/api/v1/privacy/account` | Mandatory |

---

## 2. Full Store Description (Markdown Format)

```text
Preserve your notifications legitimately. RJ MsgRecover creates an encrypted, personal archive of accessible notifications and incoming media files so you never lose track of important messages or information.

🔒 YOUR MESSAGES. PRESERVED & ENCRYPTED.
RJ MsgRecover runs locally on your Android device to capture notification events from your chosen messaging apps, allowing you to review past alerts, search historical conversations, and keep an organized archive offline and in the cloud.

✨ CORE FEATURES:
• Notification Message Archive: Review messages legitimately exposed through Android notifications even after you dismiss them.
• Media Preservation: Automatically catalog accessible images, audio, voice notes, and documents received with notifications.
• Hardware Keystore Encryption: All local messages are encrypted on your device using AES-256-GCM authenticated encryption.
• Encrypted Cloud Backup: Optional backup to private, authenticated cloud storage with full data portability.
• Single-Device Cryptographic Binding: Protect your account with strict single-active-device authorization.
• Accurate Event Classification: Accurately distinguishes between user notification dismissal and active messages without false claims.
• Storage Manager: Control local retention windows (30, 60, 90 days, or indefinite) and prune cache with a single tap.
• GDPR & CCPA Rights: Full personal data export in machine-readable JSON and one-click irreversible account deletion.

🛡️ PRIVACY & SECURITY FIRST:
• No private database cracking or hacking.
• Does not bypass WhatsApp, Telegram, or Android encryption or sandboxes.
• Does not require root access, Accessibility Services, or undocumented APIs.
• Zero advertising trackers or third-party behavioral profiling.
• Fully compliant with Google Play Data Safety policies.

⚠️ IMPORTANT PRODUCT LIMITATION:
RJ MsgRecover is a personal notification archiver. It only records notifications and media legitimately exposed by Android while the service is active. It cannot access messages received while your device was powered off, chats with notifications silenced, or databases restricted by other applications.
```

---

## 3. Google Play Data Safety Declaration

### Data Collection & Usage Summary

| Data Type | Collected | Shared with Third Parties | Purpose | Ephemeral? | Encrypted in Transit? | Encrypted at Rest? | Deletion Request Available? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Messages (Notifications)** | Yes | **No** | App functionality, Personal archive, Backup & restore | No | **Yes (TLS 1.3 / HTTPS)** | **Yes (AES-256-GCM)** | **Yes (Automated API + In-App)** |
| **Photos & Videos** | Yes (Optional) | **No** | Backup & restore, Offline viewer | No | **Yes (TLS 1.3 / HTTPS)** | **Yes (Private Signed Cloud)** | **Yes (Automated API + In-App)** |
| **Audio Files & Voice Notes** | Yes (Optional) | **No** | Backup & restore, Voice archive | No | **Yes (TLS 1.3 / HTTPS)** | **Yes (Private Signed Cloud)** | **Yes (Automated API + In-App)** |
| **Documents (PDF, DOCX)** | Yes (Optional) | **No** | Backup & restore, Document catalog | No | **Yes (TLS 1.3 / HTTPS)** | **Yes (Private Signed Cloud)** | **Yes (Automated API + In-App)** |
| **Device or other IDs** | Yes | **No** | Fraud prevention, Single-device cryptographic binding | No | **Yes (TLS 1.3 / HTTPS)** | **Yes (MongoDB Atlas)** | **Yes (Cascade Purged)** |
| **User Account Info** | Yes | **No** | Account management, Authentication | No | **Yes (TLS 1.3 / HTTPS)** | **Yes (Argon2id)** | **Yes (Cascade Purged)** |

---

## 4. Prominent In-App Disclosure Text

*(Displayed prominently before the Android Notification Access system settings prompt)*

> **RJ MsgRecover Notification Access Disclosure**  
>  
> To archive incoming messages before they disappear, **RJ MsgRecover requires Android Notification Access (`NotificationListenerService`)**.  
>  
> **What this allows:**  
> • Capturing notification sender names, timestamps, and message text from your chosen apps.  
> • Preserving accessible attachments associated with incoming notification alerts.  
>  
> **What this does NOT do:**  
> • RJ MsgRecover NEVER reads your passwords, banking alerts, or two-factor authentication codes (excluded by default).  
> • It does NOT access private databases of other messaging applications.  
> • It does NOT share your messages with advertisers or unauthorized third parties.  
>  
> You can revoke this permission at any time in Android System Settings.

---

## 5. Visual Asset Specifications

- **App Icon:** 512 x 512 px PNG (32-bit, up to 1024 KB), matching `#101116` dark surface and `#6366F1` indigo shield symbol.
- **Feature Graphic:** 1024 x 500 px PNG/JPEG, highlighting tagline: *"Your Messages. Preserved."*
- **Screenshots (Minimum 4):**
  1. *Dashboard & Stats:* Active notification protection and 24h archive counters.
  2. *Encrypted Archive:* Searchable conversation stream with app badges.
  3. *Media Archive:* Clean grid of preserved photos, videos, voice notes, and documents.
  4. *Privacy & Cloud Backup:* AES-256 verification and single-device security controls.
