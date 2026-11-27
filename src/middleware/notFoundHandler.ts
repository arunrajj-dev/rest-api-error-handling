import type { RequestHandler } from 'express';
import { NotFoundError } from '../errors/httpErrors.ts';

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new NotFoundError());
};
