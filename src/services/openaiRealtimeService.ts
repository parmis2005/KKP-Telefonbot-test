import WebSocket from 'ws';

import type { Env } from '../config/env.js';
import type { Logger } from '../lib/logger.js';

interface OpenAIRealtimeCallbacks {
  onAudioDelta?: (audioBase64: string) => void;
  onTranscript?: (text: string) => void;
  onError?: (error: string) => void;
}

export class OpenAIRealtimeService {
  private socket: WebSocket | null = null;

  constructor(
    private readonly env: Env,
    private readonly logger: Logger,
    private readonly callbacks: OpenAIRealtimeCallbacks = {}
  ) {}

  get isConfigured(): boolean {
    return Boolean(this.env.OPENAI_API_KEY);
  }

  get isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  async connect(systemPrompt: string): Promise<boolean> {
    if (!this.isConfigured) {
      this.logger.warn('OpenAI realtime API key missing, running in demo mode');
      return false;
    }

    if (this.isConnected) {
      return true;
    }

    const url = `wss://api.openai.com/v1/realtime?model=${encodeURIComponent(this.env.OPENAI_REALTIME_MODEL)}`;

    await new Promise<void>((resolve, reject) => {
      const socket = new WebSocket(url, {
        headers: {
          Authorization: `Bearer ${this.env.OPENAI_API_KEY}`
        }
      });

      socket.once('open', () => {
        this.socket = socket;
        this.logger.info('Connected to OpenAI Realtime API', {
          model: this.env.OPENAI_REALTIME_MODEL
        });
        this.configureSession(systemPrompt);
        resolve();
      });

      socket.on('message', (buffer) => {
        this.handleMessage(buffer.toString());
      });

      socket.on('close', (code, reason) => {
        this.logger.warn('OpenAI realtime connection closed', {
          code,
          reason: reason.toString()
        });
        this.socket = null;
      });

      socket.on('error', (error) => {
        this.logger.error('OpenAI realtime connection error', { error: error.message });
        this.callbacks.onError?.(error.message);
        reject(error);
      });
    }).catch((error) => {
      this.socket = null;
      this.logger.error('Failed to initialize OpenAI realtime session', {
        error: error instanceof Error ? error.message : String(error)
      });
      return false;
    });

    return this.isConnected;
  }

  private configureSession(systemPrompt: string): void {
    this.sendEvent({
      type: 'session.update',
      session: {
        type: 'realtime',
        instructions: systemPrompt,
        audio: {
          input: {
            format: {
              type: 'audio/pcmu'
            },
            turn_detection: {
              type: 'server_vad',
              create_response: true,
              interrupt_response: true
            }
          },
          output: {
            format: {
              type: 'audio/pcmu'
            },
            voice: 'marin'
          }
        }
      }
    });
  }

  sendAudioInput(audioBase64: string): void {
    this.sendEvent({
      type: 'input_audio_buffer.append',
      audio: audioBase64
    });
  }

  requestResponse(): void {
    this.sendEvent({
      type: 'response.create',
      response: {
        audio: {
          output: {
            format: {
              type: 'audio/pcmu'
            },
            voice: 'marin'
          }
        }
      }
    });
  }

  disconnect(): void {
    this.socket?.close();
    this.socket = null;
  }

  private sendEvent(event: Record<string, unknown>): void {
    if (!this.isConnected || !this.socket) {
      return;
    }

    this.socket.send(JSON.stringify(event));
  }

  private handleMessage(raw: string): void {
    try {
      const payload = JSON.parse(raw) as Record<string, unknown>;
      const eventType = typeof payload.type === 'string' ? payload.type : 'unknown';

      if (eventType === 'response.audio.delta' && typeof payload.delta === 'string') {
        this.callbacks.onAudioDelta?.(payload.delta);
        return;
      }

      if (
        eventType === 'response.audio_transcript.delta' &&
        typeof payload.delta === 'string'
      ) {
        this.callbacks.onTranscript?.(payload.delta);
        return;
      }

      if (eventType === 'error') {
        const errorMessage =
          typeof payload.error === 'object' && payload.error !== null && 'message' in payload.error
            ? String(payload.error.message)
            : 'Unknown realtime error';
        this.logger.error('OpenAI realtime server error', { error: errorMessage });
        this.callbacks.onError?.(errorMessage);
        return;
      }

      this.logger.debug('Unhandled OpenAI realtime event', { eventType });
    } catch (error) {
      this.logger.error('Failed to parse OpenAI realtime event', {
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
}
