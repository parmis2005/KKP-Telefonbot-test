import { Router } from 'express';
import { z } from 'zod';

import type { Env } from '../config/env.js';
import type { Logger } from '../lib/logger.js';
import type { CallLogService } from '../services/callLogService.js';
import { TwilioService } from '../services/twilioService.js';

const outboundCallSchema = z.object({
  phoneNumber: z.string().min(1),
  confirmed: z.boolean(),
  callbackReason: z.string().min(1),
  contactName: z.string().min(1).optional(),
  fileReference: z.string().min(1).optional()
});

export const createOutboundCallRouter = (
  env: Env,
  logger: Logger,
  callLogService: CallLogService
): Router => {
  const router = Router();
  const twilioService = new TwilioService(env, logger);

  router.post('/outbound-call', async (request, response) => {
    const parsedBody = outboundCallSchema.safeParse(request.body);

    if (!parsedBody.success) {
      response.status(400).json({
        error: 'Invalid request body',
        details: parsedBody.error.flatten()
      });
      return;
    }

    try {
      const callbackBaseUrl = env.PUBLIC_URL ?? `http://localhost:${env.PORT}`;
      const callbackUrl = `${callbackBaseUrl}/twilio/incoming-call`;
      const result = await twilioService.startOutboundCall(parsedBody.data, callbackUrl);

      callLogService.add({
        id: crypto.randomUUID(),
        direction: 'outbound',
        phoneNumber: parsedBody.data.phoneNumber,
        category: 'callback-request',
        status: result.mode === 'simulated' ? 'simulated' : 'queued',
        createdAt: new Date().toISOString(),
        notes: result.message,
        details: {
          callbackReason: parsedBody.data.callbackReason,
          fileReference: parsedBody.data.fileReference
        }
      });

      response.json({
        success: true,
        testMode: env.TEST_MODE,
        result
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown outbound call error';
      logger.warn('Outbound call request rejected', { error: message });
      response.status(400).json({
        success: false,
        error: message
      });
    }
  });

  return router;
};
