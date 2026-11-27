import { Router, type RequestHandler } from 'express';
import { AppError } from '../../errors/AppError.ts';
import {
  methodNotAllowed,
  routeMetadata,
} from '../../middleware/routeMetadata.ts';
import { validateRequest } from '../../middleware/validateRequest.ts';
import { success } from '../../utils/apiResponse.ts';
import {
  createUserRequest,
  listUserRequest,
  updateUserRequest,
  userByIdRequest,
} from './user.schema.ts';
import { createUserService } from './user.service.ts';

const requireJson: RequestHandler = (req, _res, next) => {
  if (
    req.is('application/json') ||
    req.get('Content-Type')?.split(';')[0].trim().toLowerCase() ===
      'application/json'
  ) {
    next();
    return;
  }
  next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Use application/json'));
};

export function createUserRouter() {
  const service = createUserService();
  const router = Router();

  router
    .route('/')
    .all(routeMetadata('/api/users'))
    .get(
      validateRequest(listUserRequest, async ({ query }, _req, res) => {
        success(res, await service.list(query.limit));
      }),
    )
    .post(
      requireJson,
      validateRequest(createUserRequest, ({ body }, _req, res) => {
        const user = service.create(body);
        res.location('/api/users/' + user.id);
        success(res, user, 201);
      }),
    )
    .all(methodNotAllowed('GET, HEAD, POST, OPTIONS'));

  router
    .route('/:id')
    .all(routeMetadata('/api/users/:id'))
    .get(
      validateRequest(userByIdRequest, ({ params }, _req, res) => {
        success(res, service.get(params.id));
      }),
    )
    .patch(
      requireJson,
      validateRequest(updateUserRequest, ({ params, body }, _req, res) => {
        success(res, service.update(params.id, body));
      }),
    )
    .delete(
      validateRequest(userByIdRequest, ({ params }, _req, res) => {
        service.remove(params.id);
        res.status(204).end();
      }),
    )
    .all(methodNotAllowed('GET, HEAD, PATCH, DELETE, OPTIONS'));

  return router;
}
