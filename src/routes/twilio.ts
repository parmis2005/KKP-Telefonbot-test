import { Router } from 'express';

import type { Env } from '../config/env.js';
import type { Logger } from '../lib/logger.js';
import { TwilioService } from '../services/twilioService.js';

const resolveBaseUrl = (env: Env, request: { protocol: string; get(name: string): string | undefined }): string => {
  if (env.PUBLIC_URL) {
    return env.PUBLIC_URL;
  }

  const host = request.get('host') ?? `localhost:${env.PORT}`;
  return `${request.protocol}://${host}`;
};

export const createTwilioRouter = (env: Env, logger: Logger): Router => {
  const router = Router();
  const twilioService = new TwilioService(env, logger);

  router.post('/incoming-call', (request, response) => {
    const baseUrl = resolveBaseUrl(env, request);
    const twiml = twilioService.createIncomingCallTwiml(baseUrl);

    logger.info('Generated incoming call TwiML', { baseUrl });
    response.type('text/xml').send(twiml);
  });

  return router;
};
