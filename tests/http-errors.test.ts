import { expect, it } from 'vitest';
import {
  BadRequestError,
  ValidationError,
  NotFoundError,
  ConflictError,
  UnauthorizedError,
  ForbiddenError,
  ServiceUnavailableError,
} from '../src/errors/httpErrors.ts';

it.each([
  [new BadRequestError(), 400, 'BAD_REQUEST'],
  [new ValidationError([]), 422, 'VALIDATION_ERROR'],
  [new NotFoundError(), 404, 'ROUTE_NOT_FOUND'],
  [new ConflictError(), 409, 'CONFLICT'],
  [new UnauthorizedError(), 401, 'UNAUTHORIZED'],
  [new ForbiddenError(), 403, 'FORBIDDEN'],
  [new ServiceUnavailableError(), 503, 'SERVICE_UNAVAILABLE'],
])('exposes structured metadata for %s', (error, statusCode, code) => {
  expect(error).toMatchObject({
    statusCode,
    code,
    isOperational: true,
    category: statusCode < 500 ? 'client' : 'operational',
  });
});

it('preserves an underlying cause', () => {
  const cause = new Error('upstream timeout');
  expect(new ServiceUnavailableError({ cause }).cause).toBe(cause);
});
