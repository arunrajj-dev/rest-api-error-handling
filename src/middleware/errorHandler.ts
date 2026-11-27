import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError.ts';
import { BadRequestError, ValidationError } from '../errors/httpErrors.ts';
import type { Issue } from '../types/api.types.ts';
import type { Logger } from '../utils/logger.ts';

const messages: Readonly<Record<string, string>> = {
  invalid_type: 'Required value is missing or has the wrong type',
  invalid_format: 'Invalid format',
  too_small: 'Value is below the minimum',
  too_big: 'Value exceeds the maximum',
  unrecognized_keys: 'Unexpected fields',
  invalid_value: 'Value is not allowed',
};

export function validationIssues(error: ZodError): Issue[] {
  return error.issues.map(({ path, code }) => ({
    field: path.map(String).join('.') || 'request',
    code,
    message: messages[code] ?? 'Invalid value',
  }));
}

function normalize(error: unknown): AppError | undefined {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError)
    return new ValidationError(validationIssues(error), { cause: error });
  if (error instanceof URIError) {
    return new BadRequestError('Invalid URL encoding', 'INVALID_URL', {
      cause: error,
    });
  }
  if (!(error instanceof Error) || !('type' in error)) return;

  switch (error.type) {
    case 'entity.parse.failed':
      return new BadRequestError('Malformed JSON', 'MALFORMED_JSON', {
        cause: error,
      });
    case 'entity.too.large':
      return new AppError(
        413,
        'PAYLOAD_TOO_LARGE',
        'Request body is too large',
        { cause: error },
      );
    case 'charset.unsupported':
    case 'encoding.unsupported':
      return new AppError(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'Unsupported request encoding',
        { cause: error },
      );
    case 'request.aborted':
    case 'request.size.invalid':
      return new BadRequestError('Incomplete request body');
  }
}

export function errorHandler(log: Logger): ErrorRequestHandler {
  return (error: unknown, req, res, next) => {
    const known = normalize(error);
    const status = known?.statusCode ?? 500;
    const code = known?.code ?? 'INTERNAL_ERROR';
    log(status >= 500 ? 'error' : 'warn', {
      event: 'request_error',
      requestId: res.locals.requestId,
      route: res.locals.route,
      method: req.method,
      status,
      code,
      category: known?.category ?? 'programming',
      headersSent: res.headersSent,
    });

    if (res.headersSent) {
      // The default handler closes the response. Give it a safe error to log.
      next(new Error(code));
      return;
    }

    res.status(status).json({
      success: false,
      error: {
        code,
        message: known?.message ?? 'Internal server error',
        ...(known?.details && { details: known.details }),
      },
      requestId: res.locals.requestId,
    });
  };
}
