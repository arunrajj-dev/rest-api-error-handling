import { Router } from 'express';
import { setImmediate } from 'node:timers';
import { z } from 'zod';
import {
  BadRequestError,
  ServiceUnavailableError,
} from '../errors/httpErrors.ts';
import {
  methodNotAllowed,
  routeMetadata,
} from '../middleware/routeMetadata.ts';
import { validateRequest } from '../middleware/validateRequest.ts';
import { success } from '../utils/apiResponse.ts';
import type { Logger } from '../utils/logger.ts';

const validateQuery = z.object({ query: z.strictObject({ email: z.email() }) });
const asyncModes = z.object({
  query: z.strictObject({
    mode: z.enum(['callback', 'background']).optional(),
  }),
});

function failDependency(): never {
  throw new ServiceUnavailableError();
}

async function loadDependency() {
  await Promise.resolve();
  failDependency();
}

export function createDemoRouter(log: Logger) {
  const router = Router();
  const allow = 'GET, HEAD, OPTIONS';

  router
    .route('/sync-error')
    .all(routeMetadata('/api/demo/sync-error'))
    .get(() => {
      throw new BadRequestError(
        'Synchronous demo rejected the request',
        'SYNC_DEMO_ERROR',
      );
    })
    .all(methodNotAllowed(allow));

  router
    .route('/async-error')
    .all(routeMetadata('/api/demo/async-error'))
    .get(
      validateRequest(asyncModes, ({ query }, _req, res, next) => {
        if (query.mode === 'callback') {
          setImmediate(() => {
            try {
              failDependency();
            } catch (error) {
              next(error);
            }
          });
          return;
        }
        if (query.mode === 'background') {
          const { requestId, route } = res.locals;
          void loadDependency().catch(() => {
            log('error', {
              event: 'background_error',
              requestId,
              route,
              category: 'operational',
              code: 'SERVICE_UNAVAILABLE',
            });
          });
          success(res, { status: 'scheduled' }, 202);
          return;
        }
        // The default mode demonstrates an awaited rejection reaching Express 5.
        return loadDependency();
      }),
    )
    .all(methodNotAllowed(allow));

  router
    .route('/validation-error')
    .all(routeMetadata('/api/demo/validation-error'))
    .get(
      validateRequest(validateQuery, (_input, _req, res) =>
        success(res, { valid: true }),
      ),
    )
    .all(methodNotAllowed(allow));

  router
    .route('/unexpected-error')
    .all(routeMetadata('/api/demo/unexpected-error'))
    .get(() => {
      throw new Error('Simulated internal dependency detail');
    })
    .all(methodNotAllowed(allow));

  return router;
}
