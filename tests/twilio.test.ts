import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';

const createTestEnv = () =>
  parseEnv({
    PORT: '3001',
    NODE_ENV: 'test',
    TEST_MODE: 'true',
    PUBLIC_URL: 'https://example.test'
  });

describe('Twilio routes', () => {
  it('returns valid TwiML for incoming calls', async () => {
    const response = await request(createApp(createTestEnv())).post('/twilio/incoming-call');

    expect(response.status).toBe(200);
    expect(response.type).toContain('text/xml');
    expect(response.text).toContain('<Response>');
    expect(response.text).toContain('Ich bin der digitale Telefonassistent');
    expect(response.text).toContain('wss://example.test/ws/media-stream');
  });

  it('simulates outbound calls in test mode', async () => {
    const response = await request(createApp(createTestEnv()))
      .post('/twilio/outbound-call')
      .send({
        phoneNumber: '+491234567890',
        confirmed: true,
        callbackReason: 'callback-request'
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.testMode).toBe(true);
    expect(response.body.result.mode).toBe('simulated');
  });

  it('rejects invalid phone numbers', async () => {
    const response = await request(createApp(createTestEnv()))
      .post('/twilio/outbound-call')
      .send({
        phoneNumber: '01234',
        confirmed: true,
        callbackReason: 'callback-request'
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error).toContain('Invalid phone number');
  });

  it('rejects outbound calls without explicit confirmation', async () => {
    const response = await request(createApp(createTestEnv()))
      .post('/twilio/outbound-call')
      .send({
        phoneNumber: '+491234567890',
        confirmed: false,
        callbackReason: 'callback-request'
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error).toContain('explicit confirmation is missing');
  });
});
