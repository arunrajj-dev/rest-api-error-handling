import { AppError } from './AppError.ts';
import type { Issue } from '../types/api.types.ts';

export class BadRequestError extends AppError {
  constructor(
    message = 'Bad request',
    code = 'BAD_REQUEST',
    options?: ErrorOptions,
  ) {
    super(400, code, message, options);
  }
}

export class ValidationError extends AppError {
  constructor(details: readonly Issue[], options?: ErrorOptions) {
    super(422, 'VALIDATION_ERROR', 'Request validation failed', {
      ...options,
      details,
    });
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Route not found', code = 'ROUTE_NOT_FOUND') {
    super(404, code, message);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource already exists', code = 'CONFLICT') {
    super(409, code, message);
  }
}

export class UnauthorizedError extends AppError {
  constructor() {
    super(401, 'UNAUTHORIZED', 'Authentication required');
  }
}

export class ForbiddenError extends AppError {
  constructor() {
    super(403, 'FORBIDDEN', 'Access denied');
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(options?: ErrorOptions) {
    super(
      503,
      'SERVICE_UNAVAILABLE',
      'Service temporarily unavailable',
      options,
    );
  }
}
