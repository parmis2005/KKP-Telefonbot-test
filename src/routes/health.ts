import { Router } from 'express';

import type { Env } from '../config/env.js';
import { logger } from '../lib/logger.js';

export const createHealthRouter = (env: Env): Router => {
  const router = Router();

  router.get('/', (_request, response) => {
    response.json({
      status: 'ok',
      service: 'kkp-telefonbot',
      testMode: env.TEST_MODE,
      realtimeConfigured: Boolean(env.OPENAI_API_KEY),
      timestamp: new Date().toISOString()
    });
  });

  logger.debug('Health route initialized');

  return router;
};
