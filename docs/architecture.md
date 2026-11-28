# Architecture Overview – RJ MsgRecover

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph AndroidDevice ["Android Client (RJ MsgRecover)"]
        NLS["NotificationListenerService (Kotlin)"] --> EvtNorm["Event Normalizer & Deduplicator"]
        EvtNorm --> SQLite["Local SQLite (AES-256-GCM Encrypted)"]
        SQLite --> OfflineQueue["Upload Queue (WorkManager)"]
        UI["React Native UI (Expo Router + Zustand)"] --> SQLite
    end

    subgraph BackendServices ["Backend Services (Node.js/Express)"]
        AuthMiddleware["JWT & Device Authorization Middleware"]
        API["REST API (TypeScript + Zod)"]
        AuthMiddleware --> API
    end

    subgraph Storage ["Cloud Persistence"]
        Mongo["MongoDB Atlas (Metadata & User Data)"]
        Cloudinary["Cloudinary (Signed & Authenticated Media)"]
    end

    OfflineQueue -- "HTTPS (Signed REST)" --> AuthMiddleware
    API --> Mongo
    OfflineQueue -- "Encrypted Upload" --> Cloudinary
```

## 2. Core Architectural Principles

1. **Legitimate Capture Only:** Utilizes solely Android's `NotificationListenerService`. Never accesses third-party databases, root access, or accessibility services.
2. **Offline-First:** Local storage is the primary source of truth for the mobile client. Data is persisted locally before queuing for cloud backup.
3. **Cryptographic Device Binding:** Only one active, verified device key per account can sync.
4. **End-to-End Cryptography:** Client encrypts sensitive message payload and media files before transmission using AES-256-GCM.
