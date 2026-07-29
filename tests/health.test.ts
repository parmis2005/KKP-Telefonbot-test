import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';

describe('GET /health', () => {
  it('returns health information', async () => {
    const env = parseEnv({
      PORT: '3001',
      NODE_ENV: 'test',
      TEST_MODE: 'true'
    });

    const response = await request(createApp(env)).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe('kkp-telefonbot');
    expect(response.body.testMode).toBe(true);
  });
});
