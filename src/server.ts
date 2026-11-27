import { createApp } from './app.ts';
import { readEnvironment } from './config/environment.ts';
import { logger } from './utils/logger.ts';

try {
  const { NODE_ENV, PORT } = readEnvironment();
  const server = createApp({ mode: NODE_ENV }).listen(PORT, () =>
    logger('info', { event: 'listening', port: PORT }),
  );
  server.on('error', () => {
    logger('error', { event: 'listen_error', code: 'LISTEN_FAILED' });
    process.exitCode = 1;
  });
} catch {
  logger('error', { event: 'listen_error', code: 'INVALID_CONFIGURATION' });
  process.exitCode = 1;
}
