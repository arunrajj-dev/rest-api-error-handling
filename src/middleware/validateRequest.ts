import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';
import { ValidationError } from '../errors/httpErrors.ts';
import { validationIssues } from './errorHandler.ts';

export function validateRequest<Output>(
  schema: ZodType<Output>,
  handle: (
    input: Output,
    req: Request,
    res: Response,
    next: NextFunction,
  ) => void | Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    const parsed = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });
    if (!parsed.success) {
      next(
        new ValidationError(validationIssues(parsed.error), {
          cause: parsed.error,
        }),
      );
      return;
    }

    return handle(parsed.data, req, res, next);
  };
}
