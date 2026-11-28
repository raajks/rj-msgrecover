# Privacy Policy – RJ MsgRecover

**Effective Date:** November 28, 2026  
**Last Updated:** November 28, 2026

## 1. Introduction
RJ MsgRecover ("we", "our", or "the Application") is an Android application designed to provide personal notification and media archiving for the device owner. This Privacy Policy outlines what information the Application captures, how that information is handled, stored, protected, and the controls you have over your data.

## 2. Fundamental Principles
1. **Personal Archive Purpose:** RJ MsgRecover operates exclusively on the device owner's personal device for the device owner's personal archival needs.
2. **No Secret or Covert Extraction:** We do not access third-party application internal databases, do not bypass WhatsApp or Telegram encryption, and do not use Accessibility Services to spy on user activity.
3. **Notification-Only Scope:** We only capture information that is legitimately exposed through standard Android notification events when explicitly permitted by the user via Android Notification Access settings.
4. **No False Claims of Sender Deletion:** If a notification is dismissed or cancelled, we record the event as a notification removal and do not assert that the sender deleted a message.

## 3. Data We Collect
- **Notification Content:** Application package name, sender name, conversation title, notification text snippet, and arrival timestamp.
- **Media Attachments:** Accessible media files exposed via legitimate Android media storage that the user has authorized us to archive.
- **Device Metadata:** Device model, OS version, public key, and random device UUID strictly for single-device authorization enforcement.
- **Account Information:** Name, email, and password hash (Argon2id) for optional cloud backup synchronization.

## 4. Encryption & Security
- **Local Storage:** Stored in a local database encrypted with AES-256-GCM using hardware-backed Android Keystore keys.
- **Cloud Backup:** Optional cloud backups are transmitted strictly over HTTPS and stored with user-level isolation in MongoDB Atlas and Cloudinary authenticated vaults.

## 5. User Rights & Data Deletion
You retain complete ownership of your archived data. You may:
- Revoke notification access at any time through Android Settings.
- Turn off cloud synchronization at any time.
- Request full export of your personal archive via `/privacy/export`.
- Permanently delete specific messages or delete your entire account and all associated cloud backups via `/privacy/delete-account`.
