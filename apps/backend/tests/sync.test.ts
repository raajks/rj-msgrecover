import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { User } from '../src/models/User.js';
import { Device } from '../src/models/Device.js';
import { Message } from '../src/models/Message.js';
import { Media } from '../src/models/Media.js';
import { SyncLog } from '../src/models/SyncLog.js';

describe('Cloud Backup, Message Sync & Media Management Tests', () => {
  const app = createApp();

  let accessToken = '';
  let userId = '';
  let authorizedDeviceId = '';
  let revokedDeviceId = '';
  let testEventId1 = `evt_test_${Date.now()}_1`;
  let testEventId2 = `evt_test_${Date.now()}_2`;
  let createdMediaId = '';

  beforeAll(async () => {
    await connectDatabase();
    await User.deleteMany({ email: /synctest.*@example\.com/ });

    // Register test user
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Sync Test User',
        email: `synctest_${Date.now()}@example.com`,
        password: 'SecureSyncPassword123!',
      });

    accessToken = res.body.data.tokens.accessToken;
    userId = res.body.data.user.id;

    // Register primary authorized device
    const dev1Res = await request(app)
      .post('/api/v1/devices/register')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceName: 'Authorized Phone',
        platform: 'android',
        deviceFingerprint: `fingerprint_sync_1_${Date.now()}`,
        devicePublicKey: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA_sync_1',
        appVersion: '1.0.0',
        osVersion: 'Android 14',
      });

    authorizedDeviceId = dev1Res.body.data.id;

    // Register second device (which will be pending / unverified)
    const dev2Res = await request(app)
      .post('/api/v1/devices/register')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceName: 'Revoked Device',
        platform: 'android',
        deviceFingerprint: `fingerprint_sync_2_${Date.now()}`,
        devicePublicKey: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA_sync_2',
        appVersion: '1.0.0',
        osVersion: 'Android 14',
      });

    revokedDeviceId = dev2Res.body.data.id;
  });

  afterAll(async () => {
    await Message.deleteMany({ userId });
    await Media.deleteMany({ userId });
    await SyncLog.deleteMany({ userId });
    await Device.deleteMany({ userId });
    await User.deleteMany({ email: /synctest.*@example\.com/ });
    await disconnectDatabase();
  });

  describe('Message Batch Synchronization', () => {
    it('rejects sync from unauthorized/pending device with 403', async () => {
      const res = await request(app)
        .post('/api/v1/messages/sync')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('X-Device-Id', revokedDeviceId)
        .send({
          messages: [
            {
              eventId: testEventId1,
              sourcePackage: 'com.whatsapp',
              sourceAppName: 'WhatsApp',
              senderName: 'Alice',
              messageText: 'Hello from WhatsApp!',
              messageType: 'text',
              receivedAt: Date.now(),
              capturedAt: Date.now(),
              deletionStatus: 'active',
              isGroupConversation: false,
              captureCompleteness: 'full',
            },
          ],
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('DEVICE_NOT_AUTHORIZED');
    });

    it('successfully syncs a batch of messages with authorized device', async () => {
      const res = await request(app)
        .post('/api/v1/messages/sync')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('X-Device-Id', authorizedDeviceId)
        .send({
          messages: [
            {
              eventId: testEventId1,
              sourcePackage: 'com.whatsapp',
              sourceAppName: 'WhatsApp',
              senderName: 'Alice',
              conversationTitle: 'Alice',
              messageText: 'First preserved message',
              messageType: 'text',
              receivedAt: Date.now() - 5000,
              capturedAt: Date.now() - 4000,
              deletionStatus: 'active',
              isGroupConversation: false,
              captureCompleteness: 'full',
            },
            {
              eventId: testEventId2,
              sourcePackage: 'org.telegram.messenger',
              sourceAppName: 'Telegram',
              senderName: 'Bob',
              conversationTitle: 'Tech Group',
              messageText: 'Project update available',
              messageType: 'text',
              receivedAt: Date.now() - 2000,
              capturedAt: Date.now() - 1000,
              deletionStatus: 'notification_dismissed_by_user',
              isGroupConversation: true,
              captureCompleteness: 'full',
            },
          ],
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.syncedCount).toBe(2);
      expect(res.body.data.duplicateCount).toBe(0);
    });

    it('ensures idempotency when duplicate event IDs are re-synchronized', async () => {
      const res = await request(app)
        .post('/api/v1/messages/sync')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('X-Device-Id', authorizedDeviceId)
        .send({
          messages: [
            {
              eventId: testEventId1,
              sourcePackage: 'com.whatsapp',
              sourceAppName: 'WhatsApp',
              senderName: 'Alice',
              messageText: 'First preserved message (updated text)',
              messageType: 'text',
              receivedAt: Date.now() - 5000,
              capturedAt: Date.now() - 4000,
              deletionStatus: 'active',
              isGroupConversation: false,
              captureCompleteness: 'full',
            },
          ],
        });

      expect(res.status).toBe(200);
      expect(res.body.data.syncedCount).toBe(0);
      expect(res.body.data.duplicateCount).toBe(1);
    });

    it('GET /api/v1/messages lists synced messages with pagination', async () => {
      const res = await request(app)
        .get('/api/v1/messages?page=1&limit=10')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);
      expect(res.body.pagination.total).toBe(2);
    });

    it('GET /api/v1/messages/stats returns correct archive statistics', async () => {
      const res = await request(app)
        .get('/api/v1/messages/stats')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalMessages).toBe(2);
      expect(res.body.data.todayMessages).toBe(2);
      expect(res.body.data.appBreakdown.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Media Management & Cloudinary Integration', () => {
    it('POST /api/v1/media/upload-signature generates Cloudinary signed params', async () => {
      const res = await request(app)
        .post('/api/v1/media/upload-signature')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('X-Device-Id', authorizedDeviceId)
        .send({
          originalFilename: 'test_invoice.pdf',
          mimeType: 'application/pdf',
          fileSize: 1048576,
          mediaCategory: 'document',
          checksumSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.signature).toBeDefined();
      expect(res.body.data.folder).toContain(`rj_msgrecover/users/${userId}/media`);
      expect(res.body.data.type).toBe('authenticated');
    });

    it('POST /api/v1/media/complete records finished media upload', async () => {
      const res = await request(app)
        .post('/api/v1/media/complete')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('X-Device-Id', authorizedDeviceId)
        .send({
          originalName: 'test_image.jpg',
          mimeType: 'image/jpeg',
          fileSize: 524288,
          mediaCategory: 'image',
          cloudAssetId: `rj_msgrecover/users/${userId}/media/test_image_${Date.now()}`,
          resourceType: 'image',
          checksumSha256: 'a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.originalName).toBe('test_image.jpg');
      createdMediaId = res.body.data.id;
    });

    it('GET /api/v1/media/:id/access generates signed URL for authenticated asset', async () => {
      const res = await request(app)
        .get(`/api/v1/media/${createdMediaId}/access`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessUrl).toBeDefined();
      expect(res.body.data.expiresAtSeconds).toBe(600);
    });

    it('GET /api/v1/media lists user media files', async () => {
      const res = await request(app)
        .get('/api/v1/media?category=image')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.pagination.total).toBe(1);
    });
  });

  describe('Cloud Sync Status & Telemetry', () => {
    it('GET /api/v1/sync/status returns aggregated cloud backup telemetry', async () => {
      const res = await request(app)
        .get('/api/v1/sync/status')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.messages.total).toBe(2);
      expect(res.body.data.messages.synced).toBe(2);
      expect(res.body.data.media.total).toBe(1);
      expect(res.body.data.media.synced).toBe(1);
      expect(res.body.data.lastSyncedAt).toBeDefined();
    });

    it('POST /api/v1/sync/log records client-side batch synchronization metrics', async () => {
      const res = await request(app)
        .post('/api/v1/sync/log')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('X-Device-Id', authorizedDeviceId)
        .send({
          recordIds: [testEventId1, testEventId2],
          syncType: 'message',
          status: 'completed',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.logged).toBe(true);
    });
  });
});
