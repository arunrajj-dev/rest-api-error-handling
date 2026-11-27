# Error handling flow

```mermaid
flowchart TD
  client[Client request] --> middleware[Request ID, request logger, JSON parser]
  middleware -->|Parser error| error[Centralized error handler]
  middleware -->|Unknown route| notfound[404 middleware]
  middleware -->|Matched route| router[Route metadata and method dispatch]
  notfound --> error
  router -->|Unsupported method| error
  router --> validation[Route validation]
  validation -->|next with validation error| error
  validation -->|Validated values| controller[Route controller]
  controller --> service[Service and repository]
  service -->|Success| success[Success envelope or empty 204]
  service -->|Throw or returned Promise rejects| error
  controller -->|Unexpected exception| error
  error -->|Headers writable| envelope[Structured error response with request ID]
  error -->|Headers sent| delegate[Delegate and close connection]
```

Registration order is correlation, completion logging, JSON parsing, route dispatch, 404 fallback, then the error handler. A normal GET validates its query, awaits the service, and writes the result. Validation failures forward immediately with `next(error)`. Synchronous throws and rejected Promises returned by route or middleware callbacks reach the error handler. An unexpected exception produces a generic 500, with a structured log keyed by request ID. An unknown path falls through to the application-level 404. The handler runs after the fallback so it can render errors from all preceding layers.

In Express 5, `async` handlers return a Promise and Express forwards rejections, including throws inside an async function. In Express 4 you typically needed a wrapper or an explicit `.catch(next)`. Detached callbacks and unreturned Promises live outside the route's Promise chain. Use a local `try/catch` and `next(error)` while the response is pending. Work detached from the HTTP result needs its own catch, correlation, and reporting. When a streaming response has already started, delegate and let Express close the connection rather than attempting to write a second response. [Express error handling guide](https://expressjs.com/en/5x/guide/error-handling/)
