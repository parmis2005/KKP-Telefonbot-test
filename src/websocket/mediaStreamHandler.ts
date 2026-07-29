import type { Server as HttpServer, IncomingMessage } from 'node:http';

import { WebSocketServer } from 'ws';

import type { Env } from '../config/env.js';
import type { Logger } from '../lib/logger.js';
import { kkpSystemPrompt } from '../prompts/kkpSystemPrompt.js';
import { OpenAIRealtimeService } from '../services/openaiRealtimeService.js';

export const registerMediaStreamWebSocket = (
  server: HttpServer,
  env: Env,
  baseLogger: Logger
): void => {
  const webSocketServer = new WebSocketServer({ noServer: true });

  webSocketServer.on('connection', (socket, request: IncomingMessage) => {
    const logger = baseLogger.child({
      route: '/ws/media-stream',
      remoteAddress: request.socket.remoteAddress
    });

    logger.info('Twilio media stream connected');

    const openAI = new OpenAIRealtimeService(env, logger, {
      onAudioDelta(audioBase64) {
        socket.send(
          JSON.stringify({
            event: 'media',
            streamSid: currentStreamSid,
            media: {
              payload: audioBase64
            }
          })
        );
      },
      onTranscript(text) {
        logger.debug('OpenAI transcript delta', { text });
      },
      onError(error) {
        logger.error('OpenAI realtime callback error', { error });
      }
    });

    let currentStreamSid = '';

    void openAI.connect(kkpSystemPrompt);

    socket.on('message', (rawBuffer) => {
      try {
        const payload = JSON.parse(rawBuffer.toString()) as Record<string, unknown>;
        const eventType = typeof payload.event === 'string' ? payload.event : 'unknown';

        if (eventType === 'start') {
          const start = payload.start as { streamSid?: string } | undefined;
          currentStreamSid = start?.streamSid ?? '';
          logger.info('Twilio media stream started', { streamSid: currentStreamSid });
          return;
        }

        if (eventType === 'media') {
          const media = payload.media as { payload?: string } | undefined;
          if (typeof media?.payload === 'string') {
            openAI.sendAudioInput(media.payload);
          }
          return;
        }

        if (eventType === 'stop') {
          logger.info('Twilio media stream stopped', { streamSid: currentStreamSid });
          openAI.disconnect();
          socket.close();
          return;
        }

        logger.debug('Unhandled Twilio stream event', { eventType });
      } catch (error) {
        logger.error('Failed to process Twilio media stream event', {
          error: error instanceof Error ? error.message : String(error)
        });
      }
    });

    socket.on('close', () => {
      logger.info('Twilio media stream disconnected', { streamSid: currentStreamSid });
      openAI.disconnect();
    });

    socket.on('error', (error) => {
      logger.error('Twilio media stream socket error', { error: error.message });
      openAI.disconnect();
    });
  });

  server.on('upgrade', (request, socket, head) => {
    if (request.url !== '/ws/media-stream') {
      socket.destroy();
      return;
    }

    webSocketServer.handleUpgrade(request, socket, head, (websocket) => {
      webSocketServer.emit('connection', websocket, request);
    });
  });
};
