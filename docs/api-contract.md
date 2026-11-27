# API contract

Success responses with a body use `{ "success": true, "data": … }`. Users have `id` (UUID), `name`, `email`, and `createdAt` (ISO timestamp). Responses include `X-Request-Id`. An incoming ID may be 1–64 characters long, start with an ASCII letter or digit, and contain only ASCII letters, digits, periods, underscores, and hyphens. Use opaque identifiers and reserve the header for correlation.

Error responses use `{ "success": false, "error": { "code": "…", "message": "…" }, "requestId": "…" }`. Validation adds an ordered `error.details` array with field path, machine code, and fixed message. It omits rejected values and unknown key names. Consume the machine codes instead of parsing message text. 204 and HEAD responses carry no body. Supported paths answer OPTIONS with 204 and `Allow`.

| Status                     | Reason                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 200 OK                     | Successful health check, read, update, or validated demo query                                                     |
| 201 Created                | A user was created. `Location` identifies it                                                                       |
| 202 Accepted               | A demo background operation was scheduled, with completion pending                                                 |
| 204 No Content             | A deletion or OPTIONS request completed without a representation                                                   |
| 400 Bad Request            | The server could not parse JSON or URL encoding, or the sync demo rejected a request                               |
| 401 Unauthorized           | Reserved error class for missing or invalid credentials. HTTP 401 requires a suitable `WWW-Authenticate` challenge |
| 403 Forbidden              | Reserved error class for a refused action                                                                          |
| 404 Not Found              | No matching route or no user with the requested valid UUID                                                         |
| 405 Method Not Allowed     | Known path rejects the method. `Allow` lists supported methods                                                     |
| 409 Conflict               | The requested email conflicts with stored state                                                                    |
| 413 Content Too Large      | The JSON parser's 16 KiB limit was exceeded                                                                        |
| 415 Unsupported Media Type | A write lacks JSON media type, or the parser rejects the content encoding or charset                               |
| 422 Unprocessable Content  | A parsed request violates the schema, including parameters, query, or JSON shape                                   |
| 500 Internal Server Error  | An unexpected exception prevented the operation                                                                    |
| 503 Service Unavailable    | The async demo models a temporary dependency outage. Set `Retry-After` when a reliable retry interval is known     |

HTTP groups statuses by their hundreds digit. 1xx is informational, 2xx signals success, 3xx redirects or reuses a cached response, 4xx signals a client-visible request problem, and 5xx signals a server-side failure. Here, broken JSON syntax is 400 and well-formed JSON with an invalid email or shape is 422. Other APIs may use 400 for both if their contract clearly distinguishes causes.

POST and PATCH require `application/json`. Names are trimmed and must be 1–80 characters. Emails are trimmed, syntax-checked, limited to 254 characters, and lowercased as a project-specific canonicalization rule. Unknown body keys and empty patches are rejected. The list endpoint accepts an optional single decimal `limit` of 1–100 and rejects unknown query keys. GET serves reads, POST creates a new server-assigned resource, PATCH applies a partial update, and DELETE removes the resource. Repeated DELETE can return 404 while preserving the same final state.

The custom envelope keeps a shared success flag and correlation field. RFC 9457 offers standard `application/problem+json` fields and generic client tooling, with extension members for validation issues or IDs. Changing a published envelope would require agreement with existing clients. [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)
