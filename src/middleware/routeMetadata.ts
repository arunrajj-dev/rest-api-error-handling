import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError.ts';

export function routeMetadata(route: string): RequestHandler {
  return (_req, res, next) => {
    res.locals.route = route;
    next();
  };
}

export function methodNotAllowed(allow: string): RequestHandler {
  return (req, res, next) => {
    res.set('Allow', allow);
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next(new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed'));
  };
}
