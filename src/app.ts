import express from 'express';
import type { Mode } from './config/environment.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { notFoundHandler } from './middleware/notFoundHandler.ts';
import { requestId } from './middleware/requestId.ts';
import { requestLogger } from './middleware/requestLogger.ts';
import { createUserRouter } from './modules/users/user.routes.ts';
import { createDemoRouter } from './routes/demo.routes.ts';
import { healthRouter } from './routes/health.routes.ts';
import { logger, type Logger } from './utils/logger.ts';

export function createApp({
  mode = 'production',
  log = logger,
}: { mode?: Mode; log?: Logger } = {}) {
  const app = express();
  app.set('env', mode);
  app.disable('x-powered-by');
  app.use(requestId, requestLogger(log));
  app.use(express.json({ limit: '16kb', strict: false }));
  app.use('/health', healthRouter);
  app.use('/api/users', createUserRouter());
  if (mode !== 'production') app.use('/api/demo', createDemoRouter(log));
  app.use(notFoundHandler);
  app.use(errorHandler(log));
  return app;
}
