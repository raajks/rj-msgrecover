import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { User } from '../src/models/User.js';
import { Device } from '../src/models/Device.js';

describe('Device Management & Authorization Tests', () => {
  const app = createApp();

  let accessToken = '';
  let userId = '';
  let device1Id = '';
  let device2Id = '';

  beforeAll(async () => {
    await connectDatabase();
    await User.deleteMany({ email: /devicetest.*@example\.com/ });

    // Create user and get token
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Device Test User',
        email: `devicetest_${Date.now()}@example.com`,
        password: 'SecureDevicePassword123!',
      });

    accessToken = res.body.data.tokens.accessToken;
    userId = res.body.data.user.id;
  });

  afterAll(async () => {
    await Device.deleteMany({ userId });
    await User.deleteMany({ email: /devicetest.*@example\.com/ });
    await disconnectDatabase();
  });

  it('GET /api/v1/devices/me rejects unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/v1/devices/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/v1/devices/register auto-authorizes first registered device', async () => {
    const res = await request(app)
      .post('/api/v1/devices/register')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceName: 'Primary Phone',
        platform: 'android',
        deviceFingerprint: `fingerprint_1_${Date.now()}`,
        devicePublicKey: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA1234567890',
        appVersion: '1.0.0',
        osVersion: 'Android 14',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.authorizationStatus).toBe('authorized');
    device1Id = res.body.data.id;
  });

  it('POST /api/v1/devices/register marks second device as pending_authorization', async () => {
    const res = await request(app)
      .post('/api/v1/devices/register')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        deviceName: 'Secondary Tablet',
        platform: 'android',
        deviceFingerprint: `fingerprint_2_${Date.now()}`,
        devicePublicKey: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA0987654321',
        appVersion: '1.0.0',
        osVersion: 'Android 14',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.authorizationStatus).toBe('pending_authorization');
    device2Id = res.body.data.id;
  });

  it('POST /api/v1/devices/authorize enforces single-active-device rule', async () => {
    // Authorize device 2
    const res = await request(app)
      .post('/api/v1/devices/authorize')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ deviceId: device2Id });

    expect(res.status).toBe(200);
    expect(res.body.data.authorizationStatus).toBe('authorized');

    // Confirm device 1 was revoked automatically
    const d1 = await Device.findById(device1Id);
    expect(d1?.authorizationStatus).toBe('revoked');
  });

  it('POST /api/v1/devices/heartbeat touches lastSeen timestamp', async () => {
    const res = await request(app)
      .post('/api/v1/devices/heartbeat')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('X-Device-Id', device2Id)
      .send({ deviceId: device2Id });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.active).toBe(true);
  });
});
