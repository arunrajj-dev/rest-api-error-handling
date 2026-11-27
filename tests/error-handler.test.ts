import express from 'express';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from '../src/app.ts';
import { errorHandler } from '../src/middleware/errorHandler.ts';
import { requestId } from '../src/middleware/requestId.ts';

it('correlates unknown routes with structured logs', async () => {
  const log = vi.fn();
  const response = await request(createApp({ log }))
    .get('/missing-secret')
    .set('X-Request-Id', 'trace-123')
    .expect(404);
  expect(response.headers['x-request-id']).toBe('trace-123');
  expect(response.body).toEqual({
    success: false,
    error: { code: 'ROUTE_NOT_FOUND', message: 'Route not found' },
    requestId: 'trace-123',
  });
  expect(log.mock.calls.map(([, entry]) => entry.event)).toEqual([
    'request_error',
    'request',
  ]);
  expect(JSON.stringify(log.mock.calls)).not.toContain('missing-secret');
});

it('maps malformed JSON without reflecting the input', async () => {
  const log = vi.fn();
  const response = await request(createApp({ log }))
    .post('/health')
    .type('json')
    .send('{"secret-material":')
    .expect(400);
  expect(response.body.error).toEqual({
    code: 'MALFORMED_JSON',
    message: 'Malformed JSON',
  });
  expect(response.text + JSON.stringify(log.mock.calls)).not.toContain(
    'secret-material',
  );
});

it('rejects unsupported methods with Allow and supports OPTIONS', async () => {
  const app = createApp({ log: vi.fn() });
  await request(app)
    .delete('/health')
    .expect('Allow', 'GET, HEAD, OPTIONS')
    .expect(405);
  await request(app)
    .options('/health')
    .expect('Allow', 'GET, HEAD, OPTIONS')
    .expect(204, '');
});

it('normalizes a Zod exception thrown outside validation middleware', async () => {
  const app = express().use(requestId);
  app.get('/', () =>
    z.object({ email: z.email() }).parse({ email: 'private-value' }),
  );
  app.use(errorHandler(vi.fn()));
  const response = await request(app).get('/').expect(422);
  expect(response.body.error.details).toEqual([
    { field: 'email', code: 'invalid_format', message: 'Invalid format' },
  ]);
  expect(response.text).not.toContain('private-value');
});

it('delegates when response headers have already been sent', async () => {
  const log = vi.fn();
  const delegated = vi.fn();
  const app = express().use(requestId);
  app.get('/', (_req, res, next) => {
    res.write('partial');
    next(new Error('private-value'));
  });
  app.use(errorHandler(log));
  app.use(
    (
      error: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      void _next;
      delegated(error);
      res.end();
    },
  );
  await request(app).get('/').expect(200, 'partial');
  expect(delegated).toHaveBeenCalledWith(new Error('INTERNAL_ERROR'));
  expect(log).toHaveBeenCalledWith(
    'error',
    expect.objectContaining({ headersSent: true, status: 500 }),
  );
});
