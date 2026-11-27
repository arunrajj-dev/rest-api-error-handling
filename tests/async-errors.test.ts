import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { createApp } from '../src/app.ts';

it('catches a synchronous throw', async () => {
  const response = await request(createApp({ mode: 'test', log: vi.fn() }))
    .get('/api/demo/sync-error')
    .expect(400);
  expect(response.body.error.code).toBe('SYNC_DEMO_ERROR');
});

it.each(['', '?mode=callback'])(
  'handles request-bound async failures (%s)',
  async (query) => {
    const log = vi.fn();
    const response = await request(createApp({ mode: 'test', log }))
      .get('/api/demo/async-error' + query)
      .expect(503);
    expect(response.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(log).toHaveBeenCalledWith(
      'error',
      expect.objectContaining({
        event: 'request_error',
        code: 'SERVICE_UNAVAILABLE',
        requestId: response.body.requestId,
        category: 'operational',
      }),
    );
  },
);

it('catches detached promise failures locally without rewriting the response', async () => {
  const log = vi.fn();
  const response = await request(createApp({ mode: 'test', log }))
    .get('/api/demo/async-error?mode=background')
    .expect(202);
  expect(response.body).toEqual({
    success: true,
    data: { status: 'scheduled' },
  });
  await vi.waitFor(() =>
    expect(log).toHaveBeenCalledWith(
      'error',
      expect.objectContaining({
        event: 'background_error',
        code: 'SERVICE_UNAVAILABLE',
        requestId: response.headers['x-request-id'],
      }),
    ),
  );
  expect(
    log.mock.calls.some(([, entry]) => entry.event === 'request_error'),
  ).toBe(false);
});

it('validates the demo query without echoing its values', async () => {
  const app = createApp({ mode: 'test', log: vi.fn() });
  await request(app).get('/api/demo/validation-error').expect(422);
  await request(app)
    .get('/api/demo/validation-error?email=user%40example.com')
    .expect(200, {
      success: true,
      data: { valid: true },
    });
});

it('turns an unexpected demo exception into a generic 500', async () => {
  const response = await request(createApp({ mode: 'test', log: vi.fn() }))
    .get('/api/demo/unexpected-error')
    .expect(500);
  expect(response.body.error).toEqual({
    code: 'INTERNAL_ERROR',
    message: 'Internal server error',
  });
});
