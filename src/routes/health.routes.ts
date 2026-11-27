import { Router } from 'express';
import {
  methodNotAllowed,
  routeMetadata,
} from '../middleware/routeMetadata.ts';
import { success } from '../utils/apiResponse.ts';

export const healthRouter = Router();
healthRouter
  .route('/')
  .all(routeMetadata('/health'))
  .get((_req, res) => success(res, { status: 'ok' }))
  .all(methodNotAllowed('GET, HEAD, OPTIONS'));
