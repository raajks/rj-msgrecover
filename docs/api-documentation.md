# API Documentation – RJ MsgRecover

Base URL: `/api/v1`

## Common Response Formats

### Success Response Envelope
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "timestamp": "2026-11-28T13:20:00.000Z"
}
```

### Error Response Envelope
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error description",
    "details": null
  },
  "timestamp": "2026-11-28T13:20:00.000Z"
}
```

---

## Endpoint Catalog

### System & Health
- `GET /health` - Service health, uptime, memory, database connection status

### Authentication (`/auth`)
- `POST /auth/register` - Create user account
- `POST /auth/login` - Authenticate and issue access + refresh tokens
- `POST /auth/refresh` - Rotate tokens
- `POST /auth/logout` - Invalidate current session
- `POST /auth/forgot-password` - Request password reset
- `POST /auth/reset-password` - Complete password reset

### Devices (`/devices`)
- `POST /devices/register` - Register new device fingerprint and public key
- `GET /devices/me` - Fetch details of active authenticated device
- `POST /devices/authorize` - Authorize device (enforces single-active-device policy)
- `POST /devices/revoke` - Revoke device access
- `POST /devices/heartbeat` - Update lastSeen timestamp

### Messages (`/messages`)
- `POST /messages/sync` - Idempotent batch upload of captured notification events
- `GET /messages` - Paginated query for archived messages (filters: app, sender, date)
- `GET /messages/:id` - Retrieve message details
- `GET /messages/search` - Search message text and sender
- `GET /messages/stats` - Archive statistical breakdown
- `DELETE /messages/:id` - Delete specific message

### Media (`/media`)
- `POST /media/upload-signature` - Obtain signed upload parameters for Cloudinary
- `POST /media/complete` - Confirm encrypted media upload
- `GET /media` - Paginated media query (filters: category, status)
- `GET /media/:id` - Fetch media metadata
- `GET /media/:id/access` - Obtain short-lived signed access URL
- `DELETE /media/:id` - Delete media record and Cloudinary asset

### Backup & Sync (`/sync`, `/backup`)
- `GET /sync/status` - Current backup health and pending count
- `POST /sync/start` - Initiate synchronization
- `POST /sync/batch` - Process batch synchronization
- `POST /backup/settings` - Update backup preferences
- `POST /backup/restore` - Restore metadata

### Privacy & Consent (`/privacy`)
- `GET /privacy/data-summary` - Summary of all stored personal records
- `GET /privacy/export` - Request complete personal data archive
- `POST /privacy/delete-account` - Permanent user account and data deletion
- `POST /privacy/revoke-consent` - Revoke consent and halt cloud sync
