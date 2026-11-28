import request from 'supertest';
import { createApp } from '../src/app.js';

describe('Health and API status endpoints', () => {
  const app = createApp();

  it('GET /api/v1/health returns 200 with service health info', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('rj-msgrecover-backend');
    expect(res.body.data).toHaveProperty('status');
    expect(res.body.data).toHaveProperty('database');
  });

  it('GET /api/v1 returns 200 with api root documentation link', async () => {
    const res = await request(app).get('/api/v1');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.version).toBe('v1');
    expect(res.body.data.endpoints).toHaveProperty('health');
  });

  it('GET /api/v1/non-existent returns 404 with standard error envelope', async () => {
    const res = await request(app).get('/api/v1/non-existent');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
