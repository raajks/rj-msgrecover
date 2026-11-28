import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { User } from '../src/models/User.js';
import { Device } from '../src/models/Device.js';
import { Message } from '../src/models/Message.js';
import { Media } from '../src/models/Media.js';
import { ConsentLog } from '../src/models/ConsentLog.js';

describe('Privacy, Consent Auditing & Account Deletion Tests', () => {
  const app = createApp();

  let accessToken = '';
  let userId = '';
  let deviceId = '';

  beforeAll(async () => {
    await connectDatabase();
    await User.deleteMany({ email: /privacytest.*@example\.com/ });

    // 1. Register test user
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Privacy Test User',
        email: `privacytest_${Date.now()}@example.com`,
        password: 'SecurePrivacyPass123!',
      });

    accessToken = res.body.data.tokens.accessToken;
    userId = res.body.data.user.id;

    // 2. Register authorized device
    const devRes = await request(app)
      .post('/api/v1/devices/register')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceName: 'Pixel 8 Privacy Test',
        platform: 'android',
        deviceFingerprint: `fingerprint_priv_${Date.now()}`,
        devicePublicKey: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA_privacy_key',
        appVersion: '1.0.0',
        osVersion: 'Android 14',
      });

    deviceId = devRes.body.data.id;

    // 3. Populate an archived message and media for export and purge verification
    await request(app)
      .post('/api/v1/messages/sync')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('X-Device-Id', deviceId)
      .send({
        messages: [
          {
            eventId: `priv_evt_${Date.now()}`,
            sourcePackage: 'com.whatsapp',
            sourceAppName: 'WhatsApp',
            senderName: 'Private Sender',
            messageText: 'Confidential personal archive content',
            messageType: 'text',
            receivedAt: Date.now(),
            capturedAt: Date.now(),
            deletionStatus: 'active',
            isGroupConversation: false,
            captureCompleteness: 'full',
          },
        ],
      });

    await request(app)
      .post('/api/v1/media/complete')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('X-Device-Id', deviceId)
      .send({
        originalName: 'private_statement.pdf',
        mimeType: 'application/pdf',
        fileSize: 1048576,
        mediaCategory: 'document',
        cloudAssetId: `rj_msgrecover/users/${userId}/media/private_statement`,
        resourceType: 'raw',
        checksumSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      });
  });

  afterAll(async () => {
    await Message.deleteMany({ userId });
    await Media.deleteMany({ userId });
    await Device.deleteMany({ userId });
    await ConsentLog.deleteMany({ userId });
    await User.deleteMany({ email: /privacytest.*@example\.com/ });
    await disconnectDatabase();
  });

  it('POST /api/v1/privacy/consent records user explicit consent audit event', async () => {
    const res = await request(app)
      .post('/api/v1/privacy/consent')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('X-Device-Id', deviceId)
      .send({
        consentVersion: '1.0.0',
        disclosureVersion: '1.0.0',
        notificationAccessGranted: true,
        cloudBackupAccepted: true,
        mediaAccessGranted: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.consentVersion).toBe('1.0.0');
    expect(res.body.data.cloudBackupAccepted).toBe(true);
  });

  it('GET /api/v1/privacy/consent/history retrieves audit history', async () => {
    const res = await request(app)
      .get('/api/v1/privacy/consent/history')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].consentVersion).toBe('1.0.0');
  });

  it('GET /api/v1/privacy/summary provides personal data storage metrics', async () => {
    const res = await request(app)
      .get('/api/v1/privacy/summary')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.counts.messagesArchived).toBe(1);
    expect(res.body.data.counts.mediaFilesPreserved).toBe(1);
    expect(res.body.data.counts.authorizedDevices).toBe(1);
    expect(res.body.data.latestConsent.cloudBackupAccepted).toBe(true);
  });

  it('GET /api/v1/privacy/export exports machine-readable GDPR/CCPA archive', async () => {
    const res = await request(app)
      .get('/api/v1/privacy/export')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.exportMetadata.application).toBe('RJ MsgRecover');
    expect(res.body.data.messages.length).toBe(1);
    expect(res.body.data.media.length).toBe(1);
    expect(res.body.data.devices.length).toBe(1);
    expect(res.body.data.consentAuditTrail.length).toBeGreaterThanOrEqual(1);
  });

  it('DELETE /api/v1/privacy/account rejects deletion without exact confirmation', async () => {
    const res = await request(app)
      .delete('/api/v1/privacy/account')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ confirmation: 'delete please' });

    expect([400, 422]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });

  it('DELETE /api/v1/privacy/account permanently purges user account and all personal data', async () => {
    const res = await request(app)
      .delete('/api/v1/privacy/account')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ confirmation: 'DELETE MY ACCOUNT' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.deleted).toBe(true);
    expect(res.body.data.purgedRecords.messages).toBe(1);
    expect(res.body.data.purgedRecords.media).toBe(1);
    expect(res.body.data.purgedRecords.devices).toBe(1);

    // Verify database purge
    const userInDb = await User.findById(userId);
    expect(userInDb).toBeNull();

    const messagesInDb = await Message.find({ userId });
    expect(messagesInDb.length).toBe(0);

    const mediaInDb = await Media.find({ userId });
    expect(mediaInDb.length).toBe(0);

    const devicesInDb = await Device.find({ userId });
    expect(devicesInDb.length).toBe(0);
  });
});
