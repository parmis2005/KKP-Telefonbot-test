import express from 'express';

import type { Env } from './config/env.js';
import { logger } from './lib/logger.js';
import { createHealthRouter } from './routes/health.js';
import { createOutboundCallRouter } from './routes/outboundCalls.js';
import { createTwilioRouter } from './routes/twilio.js';
import { CallLogService } from './services/callLogService.js';

export const createApp = (env: Env) => {
  const app = express();
  const appLogger = logger.child({ env: env.NODE_ENV, testMode: env.TEST_MODE });
  const callLogService = new CallLogService();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use((request, _response, next) => {
    appLogger.info('Incoming request', {
      method: request.method,
      path: request.path
    });
    next();
  });

  app.use('/health', createHealthRouter(env));
  app.use('/twilio', createTwilioRouter(env, appLogger));
  app.use('/twilio', createOutboundCallRouter(env, appLogger, callLogService));

  app.use(
    (
      error: unknown,
      _request: express.Request,
      response: express.Response,
      next: express.NextFunction
    ) => {
      void next;
      appLogger.error('Unhandled application error', {
        error: error instanceof Error ? error.message : String(error)
      });
      response.status(500).json({
        error: 'Internal server error'
      });
    }
  );

  return app;
};
