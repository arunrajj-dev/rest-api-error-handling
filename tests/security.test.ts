import express from 'express';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { createApp } from '../src/app.ts';
import { requestId } from '../src/middleware/requestId.ts';
import { errorHandler } from '../src/middleware/errorHandler.ts';
import { requestLogger } from '../src/middleware/requestLogger.ts';

it('keeps unexpected errors generic in production and writes only approved log fields', async () => {
  const log = vi.fn();
  const app = express()
    .set('env', 'production')
    .use(requestId, requestLogger(log), express.json());
  app.post('/example', () => {
    throw new Error('internal-private-message', {
      cause: new Error('internal-private-cause'),
    });
  });
  app.use(errorHandler(log));

  const response = await request(app)
    .post('/example?token=private-query')
    .set('Authorization', 'Bearer private-token')
    .set('X-Request-Id', 'production-test')
    .send({ password: 'private-password' })
    .expect(500);
  expect(response.body).toEqual({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    requestId: 'production-test',
  });
  const output = response.text + JSON.stringify(log.mock.calls);
  expect(output).not.toMatch(/private-|stack|authorization|password/i);
  expect(log.mock.calls.map(([, entry]) => entry.event)).toEqual([
    'request_error',
    'request',
  ]);
});

it.each(['sync-error', 'async-error', 'validation-error', 'unexpected-error'])(
  'keeps the %s demo unmounted in production',
  async (route) => {
    const response = await request(
      createApp({ mode: 'production', log: vi.fn() }),
    )
      .get('/api/demo/' + route)
      .expect(404);
    expect(response.body.error.code).toBe('ROUTE_NOT_FOUND');
  },
);

it('rejects over-limit JSON with a safe 413', async () => {
  const log = vi.fn();
  const response = await request(createApp({ log }))
    .post('/api/users')
    .send({ name: 'secret'.repeat(3000) })
    .expect(413);
  expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  expect(response.text + JSON.stringify(log.mock.calls)).not.toContain(
    'secret',
  );
});

it('replaces unsafe request IDs', async () => {
  const log = vi.fn();
  const response = await request(createApp({ log }))
    .get('/unknown')
    .set('X-Request-Id', 'invalid id')
    .expect(404);
  expect(response.body.requestId).toMatch(/^[0-9a-f-]{36}$/);
  expect(response.headers['x-request-id']).toBe(response.body.requestId);
  expect(JSON.stringify(log.mock.calls)).not.toContain('invalid id');
});

it('does not echo unexpected property names or rejected values', async () => {
  const log = vi.fn();
  const response = await request(createApp({ log }))
    .post('/api/users')
    .send({
      name: 'Sample User',
      email: 'private-input',
      'private-key': 'private-value',
    })
    .expect(422);
  expect(
    response.body.error.details.map(({ field }: { field: string }) => field),
  ).toEqual(['body.email', 'body']);
  expect(response.text + JSON.stringify(log.mock.calls)).not.toContain(
    'private-',
  );
});

it('sanitizes malformed URL parameters', async () => {
  const log = vi.fn();
  const response = await request(createApp({ log }))
    .get('/api/users/private-path%ZZ')
    .expect(400);
  expect(response.body.error.code).toBe('INVALID_URL');
  expect(response.text + JSON.stringify(log.mock.calls)).not.toContain(
    'private-path',
  );
});
