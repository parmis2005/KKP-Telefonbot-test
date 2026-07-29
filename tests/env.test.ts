import { describe, expect, it } from 'vitest';

import { parseEnv } from '../src/config/env.js';

describe('environment validation', () => {
  it('accepts the demo defaults', () => {
    const env = parseEnv({
      PORT: '3000',
      NODE_ENV: 'development',
      TEST_MODE: 'true'
    });

    expect(env.PORT).toBe(3000);
    expect(env.TEST_MODE).toBe(true);
    expect(env.OPENAI_REALTIME_MODEL).toBe('gpt-realtime-2.1');
  });

  it('rejects invalid port values', () => {
    expect(() =>
      parseEnv({
        PORT: '99999',
        NODE_ENV: 'development',
        TEST_MODE: 'true'
      })
    ).toThrow(/Invalid environment configuration/);
  });
});
