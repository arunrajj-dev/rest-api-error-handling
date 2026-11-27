import { performance } from 'node:perf_hooks';
import type { RequestHandler } from 'express';
import type { Logger } from '../utils/logger.ts';

export function requestLogger(log: Logger): RequestHandler {
  return (req, res, next) => {
    const started = performance.now();
    res.once('close', () => {
      log('info', {
        event: 'request',
        requestId: res.locals.requestId,
        method: req.method,
        route: res.locals.route,
        status: res.headersSent ? res.statusCode : undefined,
        durationMs: Math.round(performance.now() - started),
        outcome: res.writableFinished ? 'finished' : 'aborted',
      });
    });
    next();
  };
}
