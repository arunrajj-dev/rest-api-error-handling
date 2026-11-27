import express from 'express';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../src/middleware/errorHandler.ts';
import { requestId } from '../src/middleware/requestId.ts';
import { validateRequest } from '../src/middleware/validateRequest.ts';

it('forwards validation errors and invokes the handler only with parsed data', async () => {
  const handle = vi.fn(
    (input: { query: { count: number } }, _req, res: express.Response) => {
      res.json(input.query);
    },
  );
  const app = express().use(requestId);
  const schema = z.object({
    query: z.object({ count: z.coerce.number().int().positive() }),
  });
  app.get('/', validateRequest(schema, handle));
  app.use(errorHandler(vi.fn()));

  const rejected = await request(app)
    .get('/?count=0')
    .set('X-Request-Id', 'test-id')
    .expect(422);
  expect(rejected.body).toEqual({
    success: false,
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details: [
        {
          field: 'query.count',
          code: 'too_small',
          message: 'Value is below the minimum',
        },
      ],
    },
    requestId: 'test-id',
  });
  expect(handle).not.toHaveBeenCalled();
  await request(app).get('/?count=3').expect(200, { count: 3 });
  expect(handle).toHaveBeenCalledOnce();
});
