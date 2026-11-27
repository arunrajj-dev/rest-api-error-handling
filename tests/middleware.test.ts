import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { createApp } from '../src/app.ts';

it('runs correlation and logging before JSON parsing and skips router middleware on parse failure', async () => {
  const log = vi.fn();
  const response = await request(createApp({ log }))
    .post('/api/users')
    .set('X-Request-Id', 'parser-order')
    .type('json')
    .send('{')
    .expect(400);
  expect(response.body.requestId).toBe('parser-order');
  expect(
    log.mock.calls.map(([, record]) => [
      record.event,
      record.requestId,
      record.route,
    ]),
  ).toEqual([
    ['request_error', 'parser-order', undefined],
    ['request', 'parser-order', undefined],
  ]);
});

it('records route metadata before validation and emits the completion log after the error', async () => {
  const log = vi.fn();
  await request(createApp({ log }))
    .get('/api/users/invalid')
    .set('X-Request-Id', 'validation-order')
    .expect(422);
  expect(log.mock.calls).toEqual([
    [
      'warn',
      expect.objectContaining({
        event: 'request_error',
        route: '/api/users/:id',
        requestId: 'validation-order',
        code: 'VALIDATION_ERROR',
        status: 422,
      }),
    ],
    [
      'info',
      expect.objectContaining({
        event: 'request',
        route: '/api/users/:id',
        requestId: 'validation-order',
        status: 422,
        outcome: 'finished',
      }),
    ],
  ]);
});

it('terminates successful requests without falling through to the 404 handler', async () => {
  const log = vi.fn();
  await request(createApp({ log })).get('/health').expect(200);
  expect(log.mock.calls).toEqual([
    [
      'info',
      expect.objectContaining({
        event: 'request',
        route: '/health',
        status: 200,
        durationMs: expect.any(Number),
      }),
    ],
  ]);
});
