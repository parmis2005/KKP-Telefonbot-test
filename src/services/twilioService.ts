import twilio from 'twilio';

import type { Env } from '../config/env.js';
import type { Logger } from '../lib/logger.js';
import type { OutboundCallRequest } from '../types/call.js';

const allowedCallbackReasons = new Set([
  'callback-request',
  'document-question',
  'appointment-request',
  'general-inquiry'
]);

export class TwilioService {
  private readonly client;

  constructor(
    private readonly env: Env,
    private readonly logger: Logger
  ) {
    this.client =
      env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN
        ? twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN)
        : null;
  }

  createIncomingCallTwiml(baseUrl: string): string {
    const response = new twilio.twiml.VoiceResponse();
    response.say(
      {
        language: 'de-DE',
        voice: 'alice'
      },
      'Guten Tag, Sie sind mit KKP verbunden. Ich bin der digitale Telefonassistent. Wie kann ich Ihnen helfen?'
    );

    const connect = response.connect();
    connect.stream({
      url: `${baseUrl.replace(/^http/i, 'ws')}/ws/media-stream`
    });

    return response.toString();
  }

  isValidPhoneNumber(phoneNumber: string): boolean {
    return /^\+[1-9]\d{7,14}$/.test(phoneNumber);
  }

  assertOutboundCallAllowed(request: OutboundCallRequest): void {
    if (!this.isValidPhoneNumber(request.phoneNumber)) {
      throw new Error('Invalid phone number. Use E.164 format, for example +491234567890.');
    }

    if (!request.confirmed) {
      throw new Error('Outbound call rejected because explicit confirmation is missing.');
    }

    if (!allowedCallbackReasons.has(request.callbackReason)) {
      throw new Error('Outbound call rejected because callback reason is not allowed.');
    }
  }

  async startOutboundCall(request: OutboundCallRequest, callbackUrl: string): Promise<{
    mode: 'simulated' | 'live';
    sid?: string;
    message: string;
  }> {
    this.assertOutboundCallAllowed(request);

    if (this.env.TEST_MODE) {
      return {
        mode: 'simulated',
        message: 'Test mode is enabled. No real outbound call was started.'
      };
    }

    if (!this.client || !this.env.TWILIO_PHONE_NUMBER) {
      throw new Error('Twilio client is not configured for live outbound calls.');
    }

    const call = await this.client.calls.create({
      to: request.phoneNumber,
      from: this.env.TWILIO_PHONE_NUMBER,
      url: callbackUrl
    });

    this.logger.info('Started live outbound call', { sid: call.sid, to: request.phoneNumber });

    return {
      mode: 'live',
      sid: call.sid,
      message: 'Live outbound call was started.'
    };
  }

  buildTransferInstruction(): { canForward: boolean; targetNumber?: string; message: string } {
    if (!this.env.KKP_FORWARDING_NUMBER) {
      return {
        canForward: false,
        message:
          'No forwarding number configured. The assistant should capture a callback request instead.'
      };
    }

    return {
      canForward: true,
      targetNumber: this.env.KKP_FORWARDING_NUMBER,
      message: 'Forwarding target is configured.'
    };
  }
}
