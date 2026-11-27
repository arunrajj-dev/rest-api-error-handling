# Interview questions

## 1. What is middleware in Express?

**30-second answer.** Middleware is a function in the request pipeline that can read or change request-scoped state, answer the client, or advance dispatch.

**Technical detail.** Express passes req, res, and next to normal middleware. Middleware can be mounted globally, on a router, or on an individual route.

```ts
app.use(requestId);
```

- **Backend example.** An onboarding API attaches a correlation ID before passing a new hire request to a controller.
- **Common mistake.** Forgetting to send a response or call next.
- **Follow-up.** Where would you mount middleware that applies only to onboarding?
- **Trade-off.** Global middleware improves consistency. Router-level middleware limits where domain-specific behavior runs.

## 2. How does Express process middleware?

**30-second answer.** Express walks matching layers in registration order and switches to error dispatch when an error is forwarded.

**Technical detail.** Method and mount paths determine matching. The parser must run before code consumes its output. The 404 fallback runs after the routes.

```ts
app.use(requestId, express.json());
```

- **Backend example.** A subscription API puts correlation before parsing so invalid JSON still receives a request ID.
- **Common mistake.** Mounting a fallback ahead of application routes.
- **Follow-up.** What changes if the JSON parser is mounted after the router?
- **Trade-off.** Global parsing is simple. Route-local parsing gives tighter control over which methods and resources consume bodies.

## 3. What is the purpose of next()?

**30-second answer.** It passes control to the next matching layer. Passing an error switches dispatch to error handlers.

**Technical detail.** Use next() when middleware performed its work without responding. Return after forwarding when more code in the current function could write or mutate state.

```ts
if (failure) return next(failure);
```

- **Backend example.** A booking policy check forwards a failed precondition to the error handler before inventory is updated.
- **Common mistake.** Calling next() after ending the response.
- **Follow-up.** How does next('route') differ from next(error)?
- **Trade-off.** Forwarding centralizes behavior. Direct responses make sense for terminal middleware such as OPTIONS.

## 4. What happens when an Express route throws an error?

**30-second answer.** A synchronous route throw reaches Express's error middleware. A detached callback needs its own error handling.

**Technical detail.** The router invokes the handler within a synchronous error boundary. An error skips ordinary middleware. A four-argument handler can map it to a status and body.

```ts
app.get('/example', () => {
  throw new Error('example');
});
```

- **Backend example.** A booking lookup throws when a required invariant fails and the client receives 500.
- **Common mistake.** Assuming that a throw inside a timer scheduled by the handler is caught the same way.
- **Follow-up.** What changes once headers have been sent?
- **Trade-off.** Expected failures can carry safe metadata. Unknown failures use a generic response.

## 5. How does Express 5 handle rejected Promises?

**30-second answer.** Express forwards rejections from Promises the route or middleware returns.

**Technical detail.** An async function returns a Promise even if its body throws. Awaiting dependencies ties their failures to that Promise. Express 4 generally needs explicit forwarding.

```ts
app.get('/example', async (_req, res) => {
  res.json(await loadRecord());
});
```

- **Backend example.** A subscription controller awaits a billing read and maps a known temporary outage to 503.
- **Common mistake.** Starting a Promise without returning, awaiting, or catching it.
- **Follow-up.** How would you handle a rejected task after sending 202?
- **Trade-off.** Awaiting makes the HTTP result depend on completion. Detached work can lower latency and needs independent failure handling.

## 6. What is centralized error-handling middleware?

**30-second answer.** It is a four-argument Express handler that translates application failures into a consistent response and records diagnostic metadata.

**Technical detail.** Register it after routes and fallback. Classify errors, log safe context, and avoid writing if the stream has started.

```ts
app.use(errorHandler(logger));
```

- **Backend example.** An onboarding API maps schema failures and missing employees through the same response contract.
- **Common mistake.** Leaving out the fourth argument or registering the handler too early.
- **Follow-up.** Where would you classify parser failures?
- **Trade-off.** A common boundary simplifies clients. Domain-specific codes still belong close to the originating operation.

## 7. Why should API errors use consistent JSON structures?

**30-second answer.** Clients can branch on codes and display validated field issues through a predictable contract.

**Technical detail.** Use HTTP status for transport semantics, a stable code for the domain, and a request ID for diagnosis. RFC 9457 supplies an interoperable alternative.

```json
{
  "success": false,
  "error": { "code": "EMAIL_CONFLICT", "message": "Email already in use" },
  "requestId": "example"
}
```

- **Backend example.** An onboarding form highlights the email field after a validation failure.
- **Common mistake.** Writing client logic that compares English message strings.
- **Follow-up.** How would you migrate a public API to Problem Details?
- **Trade-off.** A custom envelope supports compatibility with existing clients. A standard media type improves reuse across services.

## 8. What is the difference between 400 and 422?

**30-second answer.** This API uses 400 for malformed syntax and 422 for parsed requests that violate the schema.

**Technical detail.** The parser must produce a value before Zod can check required fields, formats or allowed ranges. Stable codes distinguish cases.

```json
{ "error": { "code": "MALFORMED_JSON" } }
```

- **Backend example.** Broken subscription JSON receives 400. A parsed request with an invalid plan format receives 422.
- **Common mistake.** Treating a valid but conflicting plan change as schema validation.
- **Follow-up.** What status would a JSON array receive where an object is required?
- **Trade-off.** One 400 class simplifies generic clients. A separate 422 makes field-validation failures easier to recognize.

## 9. What is the difference between 401 and 403?

**30-second answer.** 401 asks for valid authentication credentials. 403 means the server refuses the requested action.

**Technical detail.** A 401 response requires an appropriate WWW-Authenticate challenge. A 403 may apply when a valid identity lacks a permission.

```http
WWW-Authenticate: Bearer
```

- **Backend example.** An onboarding API returns 401 for missing credentials and 403 when an employee attempts an HR-only action.
- **Common mistake.** Returning 401 for an authenticated user lacking a role.
- **Follow-up.** When might an API choose 404 for a forbidden resource?
- **Trade-off.** Explicit denial helps legitimate clients. A 404 can conceal whether a sensitive resource exists.

## 10. When should an API return 404?

**30-second answer.** Use 404 when the target resource cannot be found or the API intentionally conceals its existence.

**Technical detail.** Distinguish an unmatched route from a matching route whose validated resource ID misses storage.

```ts
throw new NotFoundError('User not found', 'USER_NOT_FOUND');
```

- **Backend example.** A booking API returns 404 for a well-formed reservation ID with no matching booking.
- **Common mistake.** Returning 404 for malformed IDs when the contract defines a validation error.
- **Follow-up.** How do you distinguish routing and resource misses in logs?
- **Trade-off.** Specific codes help debugging. A service with sensitive resources may deliberately expose a single external code.

## 11. When should an API return 409?

**30-second answer.** Use 409 when otherwise valid input conflicts with current resource state.

**Technical detail.** Authoritative constraints must decide the result under concurrency. Translate the uniqueness failure at the service boundary while preserving its cause where available.

```ts
throw new ConflictError('Email already in use', 'EMAIL_CONFLICT');
```

- **Backend example.** An onboarding invite conflicts with an existing canonical email.
- **Common mistake.** Relying on a read-before-write check in a concurrent database.
- **Follow-up.** How would you distinguish a duplicate from an idempotent retry?
- **Trade-off.** A precise conflict helps clients recover. The public message should avoid disclosing unnecessary account information.

## 12. Why should unexpected errors return HTTP 500?

**30-second answer.** 500 signals an unexpected server-side failure without publishing internals.

**Technical detail.** Map unknown exceptions to a fixed message and record a request ID with a safe classification. Known temporary unavailability can map to 503.

```ts
res.status(500).json({
  success: false,
  error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
  requestId,
});
```

- **Backend example.** A subscription billing adapter receives an impossible response shape.
- **Common mistake.** Returning 200 with an error flag or exposing the exception message.
- **Follow-up.** Which failure would warrant 503 instead?
- **Trade-off.** Generic responses protect implementation details. Internal diagnostics need enough safe context to reproduce the error.

## 13. What is the difference between operational and programming errors?

**30-second answer.** An operational failure can arise during normal operation. A programming error violates an assumption in the implementation.

**Technical detail.** Client errors form a separate response category. A known dependency failure can be modeled as operational 503. An unexpected invariant violation maps to programming-category 500.

```ts
throw new ServiceUnavailableError({ cause });
```

- **Backend example.** An inventory dependency timeout is operational. A null dereference while assigning a reservation is a programming error.
- **Common mistake.** Treating every Error as a known, retryable outage.
- **Follow-up.** Which failures should a process supervisor handle?
- **Trade-off.** Classifying expected failure cases improves recovery. Too many public codes make the contract harder to evolve.

## 14. Why is runtime request validation necessary in TypeScript?

**30-second answer.** TypeScript checks source types during development. HTTP payloads arrive as untrusted runtime values.

**Technical detail.** Compile-time types disappear at runtime. A schema must normalize, reject or accept each input before service code acts.

```ts
const input = schema.parse(req.body);
```

- **Backend example.** An onboarding request sends an array where a name string is expected.
- **Common mistake.** Casting req.body to a type and assuming it was validated.
- **Follow-up.** Where should validation of domain constraints run?
- **Trade-off.** Boundary validation keeps downstream code simpler. Domain invariants also need enforcement at the authoritative write.

## 15. How does Zod validation work?

**30-second answer.** A schema describes runtime constraints and can produce typed transformed output.

**Technical detail.** parse throws ZodError. safeParse returns a discriminated result. The project maps issues to fixed messages and passes successful parsed values to route controllers.

```ts
const result = schema.safeParse({ body: req.body });
```

- **Backend example.** A subscription list validates one decimal limit and transforms it into a number.
- **Common mistake.** Using the original input after successful transformation or echoing raw issue payloads.
- **Follow-up.** What is the difference between schema input and output types?
- **Trade-off.** Coercion improves convenience but needs tight syntax rules to avoid ambiguous inputs.

## 16. How should malformed JSON be handled?

**30-second answer.** Return a safe 400 from the parser error path and retain correlation.

**Technical detail.** Install request ID and logging before parsing. Recognize the expected parser error, then serialize a fixed body and log safe metadata.

```ts
app.use(express.json({ limit: '16kb', strict: false }));
```

- **Backend example.** A booking client sends truncated JSON and the controller is never invoked.
- **Common mistake.** Sending the parser's raw message or logging the failed body.
- **Follow-up.** What should happen when the payload exceeds the limit?
- **Trade-off.** A shared parser gives consistent behavior. Large legitimate uploads might need separate limits and routes.

## 17. Why should stack traces not be exposed in production?

**30-second answer.** Stacks reveal implementation paths and sometimes values that clients have no reason to see.

**Technical detail.** Serialize a whitelist of public fields. Log stable diagnostics through approved channels and reproduce unknown failures in a controlled environment.

```ts
const code = 'INTERNAL_ERROR';
```

- **Backend example.** A billing integration embeds a private gateway detail in an exception that maps to a fixed 500 response.
- **Common mistake.** Spreading arbitrary Error properties into JSON or serializing causes into logs.
- **Follow-up.** How could you keep diagnostics useful without exposing inputs?
- **Trade-off.** Minimal logs reduce disclosure risk. Richer diagnostics need a scrubber, access controls, and a retention policy.

## 18. How do request IDs help debugging?

**30-second answer.** They let you join response, request log, and error events for one request.

**Technical detail.** Propagate a validated opaque ID or generate one. Include it in the response header and structured events. A trace ID may span downstream calls.

```ts
res.set('X-Request-Id', requestId);
```

- **Backend example.** Support gives an engineer the ID from a failed onboarding request to look up its validation and completion events.
- **Common mistake.** Using emails or tokens as IDs or assuming the ID proves identity.
- **Follow-up.** How does request correlation differ from distributed tracing?
- **Trade-off.** Accepting upstream IDs helps correlation. Generating IDs at a trusted edge reduces accidental reuse and misuse.

## 19. How would you test API error handling?

**30-second answer.** Use unit tests for error metadata and HTTP integration tests for behavior at the boundary.

**Technical detail.** Assert status, envelope, Allow or Location when applicable, correlation headers, and safe logs. Create a fresh app for isolation.

```ts
await request(app).get('/missing').expect(404);
```

- **Backend example.** A subscription API verifies a failed update leaves the previous plan unchanged.
- **Common mistake.** Checking only a status while ignoring leaked values and correlated logs.
- **Follow-up.** How would you verify a streaming failure after headers are sent?
- **Trade-off.** HTTP tests provide contract confidence. Unit tests isolate mappings and make failures easier to diagnose.

## 20. What happens if headers have already been sent when an error occurs?

**30-second answer.** The original status and headers are committed. The error handler should delegate and allow the transport to close.

**Technical detail.** Check res.headersSent before trying to write an envelope. Log the error and call next with a safe error so Express can abort the stream.

```ts
if (res.headersSent) return next(new Error(code));
```

- **Backend example.** An onboarding report times out after CSV bytes have been written.
- **Common mistake.** Trying to set a new status or write JSON into a partial CSV stream.
- **Follow-up.** How can the client detect an incomplete download?
- **Trade-off.** Buffering can preserve the ability to return an ordinary error. Streaming reduces memory use and needs explicit interruption handling.
