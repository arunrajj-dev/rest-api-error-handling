import { Router } from 'express';
import { success } from '../utils/apiResponse.ts';

export const healthRouter = Router();
healthRouter.get('/', (_req, res) => {
  res.locals.route = '/health';
  success(res, { status: 'ok' });
});
