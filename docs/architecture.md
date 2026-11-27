# Architecture

`server.ts` validates environment settings and starts the HTTP listener. `createApp` builds an independent Express app for testing and controls whether demo routes mount. The status endpoint reports process liveness.

The users router defines each resource's methods, schema, and controller callbacks. Zod validates untrusted data and passes its inferred output to a callback. The service assigns IDs and timestamps, applies patches, and translates missing records into domain-specific 404s. The repository stores records in a Map and checks canonical email uniqueness before saving. Each app owns its repository, so fresh app creation provides a deterministic empty fixture.

Express errors travel through a central middleware. Expected failures include invalid input and missing records (client errors), and known temporary dependency outages (operational server errors). These are foreseeable and represented by `AppError`; its `isOperational` flag indicates an expected failure and its category distinguishes client from operational server failures. Unexpected exceptions are treated as programming failures and map to 500. Preserve a cause when translating errors so internal diagnostics can inspect it. Log stable classifications with a request ID.

The synchronous in-memory write is atomic within one instance. A production service with concurrent writes across instances needs an authoritative uniqueness constraint and should translate that constraint's violation to 409. HTTP-level error handling preserves response safety. Supervisors, health checks, and incident diagnostics address process failures.
