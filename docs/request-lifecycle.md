# Request lifecycle

Node parses the HTTP request and Express dispatches it through a stack in registration order. A request contains a method, target, headers and optional body. An HTTP response includes a status and headers, and may include a body depending on method and status.

1. Application middleware accepts a valid `X-Request-Id` or generates a UUID, then sets the response header and `res.locals.requestId`.
2. The request logger registers a close listener for final status, timing, and completion outcome. Its callback reads route information recorded later.
3. The JSON parser reads matching requests within the 16 KiB limit. Parsing errors skip normal route middleware.
4. Router-level middleware records a fixed route template. Write routes require JSON. The schema middleware parses input and invokes the route's controller with typed data, or calls `next(error)`.
5. The controller and service build the result. Sending JSON or calling `end()` terminates the request at this layer. Known paths with an unsupported method return 405 through the error handler, and OPTIONS terminates with 204.
6. The 404 middleware forwards a missing-route error when no route claimed the request. The four-argument error handler handles errors after these layers.

`next()` continues normal dispatch. `next(error)` skips ordinary middleware. If a handler neither responds nor advances dispatch, the request remains pending until the client or infrastructure times out or disconnects. Returning a resolved Promise alone also leaves it pending. The [middleware integration tests](../tests/middleware.test.ts) check correlation before parsing, route metadata before validation, and errors before completion logs.
