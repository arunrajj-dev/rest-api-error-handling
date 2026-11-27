import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

export const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.get('X-Request-Id');
  const id =
    incoming && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(incoming)
      ? incoming
      : randomUUID();
  res.locals.requestId = id;
  res.set('X-Request-Id', id);
  next();
};
