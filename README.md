# RJ MsgRecover

> **Your Messages. Preserved.**  
> A personal notification and media archiving application for Android.

---

## Overview

**RJ MsgRecover** is an offline-first, privacy-respecting Android application that captures legitimately accessible notifications and media from user-selected messaging applications, archiving them locally with AES-256-GCM encryption and providing automated, secure cloud synchronization.

---

## Key Capabilities

- **Legitimate Notification Capture:** Preserves notifications posted by supported apps (WhatsApp, Telegram, Messenger, etc.) using Android's native `NotificationListenerService`.
- **Accurate Event Categorization:** Distinguishes between active notifications and dismissal events without falsely claiming sender deletion.
- **Offline-First Local Storage:** Fully usable offline with local SQLite database storage.
- **End-to-End Cryptography:** AES-256-GCM encrypted local storage and Cloudinary media assets with user-managed keys.
- **Single Device Security:** Hardware-backed, public-key bound authorization ensuring only one device can sync to an account.
- **Transparent Privacy & Controls:** Explicit granular consent, granular retention settings, full data export, and account deletion.

---

## Monorepo Architecture

```text
rj-msgrecover/
├── apps/
│   ├── mobile/         # React Native (Expo) + Kotlin native modules
│   └── backend/        # Node.js + Express + TypeScript + MongoDB Atlas
├── packages/
│   └── shared-types/   # Shared domain interfaces, DTOs, and Zod schemas
├── docs/               # System architecture, schemas, API guides, Play Store readiness
├── AGENTS.md           # Permanent engineering rules and development boundaries
├── .env.example        # Environment variable template
└── package.json        # Monorepo workspace configuration
```

---

## Getting Started

### Prerequisites

- **Node.js**: v20+ (Installed: v24.19.0)
- **npm**: v10+ (Installed: v11.17.0)
- **Git**: Installed
- **Java JDK**: JDK 17 (Required for Android native builds)
- **Android Studio & SDK**: Required for running on Android Emulator or building APK/AAB

### Installation

1. Clone or navigate to the repository:
   ```bash
   cd rj-msgrecover
   ```

2. Copy the environment configuration:
   ```bash
   cp .env.example .env
   ```

3. Install all dependencies across the monorepo:
   ```bash
   npm install
   ```

4. Build shared packages:
   ```bash
   npm run build --workspace=packages/shared-types
   ```

### Running Services

- **Backend Development Server:**
  ```bash
  npm run backend:dev
  ```
  Health check is accessible at `http://localhost:5000/api/v1/health`.

- **Mobile Development Server:**
  ```bash
  npm run mobile:start
  ```

---

## License

Proprietary & Confidential. All rights reserved.
