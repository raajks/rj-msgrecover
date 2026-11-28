# Testing Guide – RJ MsgRecover

## 1. Automated Testing Strategy

```text
├── Unit Tests (Backend controllers, validators, hashing, token utils)
├── Integration Tests (Supertest API routes, MongoDB memory server)
├── Mobile Unit Tests (Zustand stores, theme tokens, formatting utils)
└── Native Android Instrumentation (NotificationListenerService parsers, SQLite encryption)
```

## 2. Running Automated Tests

### Backend Unit & Integration Tests
```powershell
cd c:\xampp\htdocs\Project\rj-msgrecover\apps\backend
npm test
```

### TypeScript Type Checking across Monorepo
```powershell
cd c:\xampp\htdocs\Project\rj-msgrecover
npm run typecheck
```

## 3. Manual Verification Matrix

1. **Notification Capture Validation:**
   - Send test message to device via WhatsApp.
   - Confirm notification received and record created in local database.
   - Verify sender, timestamp, and message text match exactly.

2. **Notification Dismissal Validation:**
   - Swipe notification away.
   - Confirm event status is `notification_dismissed_by_user`.
   - Confirm app DOES NOT falsely label message as "sender deleted".

3. **Offline Resilience:**
   - Enable Airplane Mode.
   - Capture message notifications.
   - Verify local persistence.
   - Disable Airplane Mode.
   - Verify automatic background synchronization.

4. **Single Device Enforcement:**
   - Register Device A.
   - Attempt sync from Device B.
   - Confirm rejection with `UNAUTHORIZED_DEVICE`.
