# Debugging lab

Start the app in development and use the [README](../README.md) for the base URL and JSON request syntax. All request-bound failures below reach the central error handler. Match `request_error` and `request` using the response's `X-Request-Id` header.

## 1. Invalid JSON

- **Trigger.** POST `/api/users` with JSON media type and body `{"name":`.
- **Dispatch.** The JSON parser forwards an `entity.parse.failed` error before route dispatch.
- **Response.** 400 `MALFORMED_JSON`.
- **Logs.** The error and completion events share an ID and omit the body.
- **Diagnosis.** Inspect the client serializer and content type.

## 2. Missing fields

- **Trigger.** POST `/api/users` with `{}`.
- **Dispatch.** The user schema forwards a `ValidationError` through `next(error)`.
- **Response.** 422 `VALIDATION_ERROR` with `body.name` and `body.email`.
- **Logs.** Look for `request_error` and the `/api/users` template.
- **Diagnosis.** Compare the payload keys with the create schema.

## 3. Invalid email

- **Trigger.** POST `{ "name": "Example", "email": "invalid" }` to `/api/users`.
- **Dispatch.** Validation rejects the email before invoking the controller.
- **Response.** 422 with `body.email` and `invalid_format`.
- **Logs.** Look for the validation code without the submitted email.
- **Diagnosis.** Check client formatting and server-side normalization.

## 4. Invalid route parameter

- **Trigger.** GET `/api/users/invalid`.
- **Dispatch.** The route matches and UUID validation fails before lookup.
- **Response.** 422 with `params.id`.
- **Logs.** The route is logged as `/api/users/:id`.
- **Diagnosis.** Compare the ID with the UUID returned on creation.

## 5. User not found

- **Trigger.** GET `/api/users/00000000-0000-4000-8000-000000000001` on a fresh app.
- **Dispatch.** The service throws after a valid ID misses the repository.
- **Response.** 404 `USER_NOT_FOUND`.
- **Logs.** Look for the user-specific code and route template.
- **Diagnosis.** Confirm which instance owns the data and whether it restarted.

## 6. Duplicate user

- **Trigger.** POST a valid fictional user twice with the same email.
- **Dispatch.** The repository rejects the second write before changing state.
- **Response.** 409 `EMAIL_CONFLICT`.
- **Logs.** The conflict log omits the email.
- **Diagnosis.** Check canonicalization and verify that the first record still exists.

## 7. Synchronous exception

- **Trigger.** GET `/api/demo/sync-error` in development.
- **Dispatch.** Express catches the throw and skips remaining regular handlers.
- **Response.** 400 `SYNC_DEMO_ERROR`.
- **Logs.** Look for the stable demo code and client category.
- **Diagnosis.** Break on the throw and step into the error handler.

## 8. Async rejection

- **Trigger.** GET `/api/demo/async-error` in development.
- **Dispatch.** The returned Promise rejects and Express 5 forwards it.
- **Response.** 503 `SERVICE_UNAVAILABLE`.
- **Logs.** An error-level event carries the operational category.
- **Diagnosis.** Follow the returned Promise into `loadDependency`. Repeat with `?mode=callback` to observe explicit forwarding.

## 9. Unknown route

- **Trigger.** GET `/unknown`.
- **Dispatch.** The route stack falls through to the application 404 middleware, which forwards an error.
- **Response.** 404 `ROUTE_NOT_FOUND`.
- **Logs.** The error event has no route template.
- **Diagnosis.** Check the mounted path and whether applicable demo routes are enabled.

## 10. Unexpected server error

- **Trigger.** GET `/api/demo/unexpected-error` in development.
- **Dispatch.** A plain `Error` reaches the handler and receives the generic mapping.
- **Response.** 500 `INTERNAL_ERROR`.
- **Logs.** The programming-category error contains the correlation ID without the exception text.
- **Diagnosis.** Reproduce locally and pause at the exception using a debugger.

## 11. Already-sent response headers

- **Trigger.** Run `npm test -- tests/error-handler.test.ts`. The fixture writes `partial` before passing an error.
- **Dispatch.** The central handler logs and delegates. The fixture intercepts delegation. Express's default handler closes the connection in actual streaming failures.
- **Response.** The committed status stands and the stream can end prematurely, with no new JSON response..
- **Logs.** Look for `headersSent: true` and the intended error status.
- **Diagnosis.** Inspect the first write and downstream failure or timeout.

## 12. Malformed query parameters

- **Trigger.** GET `/api/users?limit=1&limit=2`.
- **Dispatch.** The query parser produces multiple values and Zod requires one decimal string.
- **Response.** 422 with `query.limit`.
- **Logs.** The validation event contains the route template without the query value.
- **Diagnosis.** Check how the caller serializes arrays and duplicate keys.
