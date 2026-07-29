import { createServer } from 'node:http';

import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { logger } from './lib/logger.js';
import { registerMediaStreamWebSocket } from './websocket/mediaStreamHandler.js';

const env = loadEnv();
const app = createApp(env);
const server = createServer(app);

registerMediaStreamWebSocket(server, env, logger.child({ component: 'media-stream' }));

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    logger.error('Port is already in use', {
      port: env.PORT
    });
    process.exit(1);
  }

  logger.error('Server failed to start', {
    error: error.message
  });
  process.exit(1);
});

server.listen(env.PORT, () => {
  logger.info('KKP telefonbot server started', {
    port: env.PORT,
    testMode: env.TEST_MODE,
    realtimeConfigured: Boolean(env.OPENAI_API_KEY)
  });
});
