# REST API Error Handling

A compact Express 5 and TypeScript API for learning how a request becomes a successful response or a safe, actionable HTTP error. A disposable users resource makes validation, missing resources, duplicate emails, middleware order, and asynchronous failures observable over HTTP.

## Getting started

Install npm and a current patch of Node.js 26 LTS. The project also supports Node.js 24 LTS.

```sh
npm ci
cp .env.example .env
npm run dev
```

In PowerShell, use `Copy-Item .env.example .env`. The server defaults to port 3000 and production mode when no environment file or environment variables are present. Set `PORT` to an integer from 1 to 65535 and `NODE_ENV` to `development`, `test`, or `production`. Environment variables take precedence over the file. Use `npm start` to run without watch mode and `NODE_ENV=production npm start` to check production explicitly. In PowerShell, set `$env:NODE_ENV = 'production'` before running `npm start`.

Node runs the source using built-in TypeScript type stripping. Use `npm run typecheck` to check types separately.

## Routes

| Method | Route                        | Result                                                                                                                              |
| ------ | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/health`                    | 200 with liveness status                                                                                                            |
| GET    | `/api/users?limit=10`        | 200 with users in insertion order                                                                                                   |
| GET    | `/api/users/:id`             | 200 with one user                                                                                                                   |
| POST   | `/api/users`                 | 201 with user and `Location`                                                                                                        |
| PATCH  | `/api/users/:id`             | 200 with updated user                                                                                                               |
| DELETE | `/api/users/:id`             | Empty 204                                                                                                                           |
| GET    | `/api/demo/sync-error`       | 400 from a synchronous throw                                                                                                        |
| GET    | `/api/demo/async-error`      | 503 from a rejected Promise. Use `?mode=callback` for explicit forwarding or `?mode=background` for 202 plus a correlated log event |
| GET    | `/api/demo/validation-error` | 422 without a valid `email` query                                                                                                   |
| GET    | `/api/demo/unexpected-error` | Generic 500                                                                                                                         |

Demo routes mount in development and test mode. All examples use fictional data. On Windows use `curl.exe` or use the request examples from a POSIX-compatible shell.

```sh
curl -i http://localhost:3000/health
curl -i -H 'Content-Type: application/json' \
  --data '{"name":"Example User","email":"user@example.com"}' \
  http://localhost:3000/api/users
curl -i http://localhost:3000/api/users?limit=1
```

Creation returns a generated UUID and ISO timestamp inside `data`. Use the returned `Location` for follow-up GET, PATCH, or DELETE requests.

```sh
curl -i -H 'Content-Type: application/json' -H 'X-Request-Id: example-validation' \
  --data '{"name":"Example User","email":"invalid"}' http://localhost:3000/api/users
curl -i -H 'X-Request-Id: example-missing' \
  http://localhost:3000/api/users/00000000-0000-4000-8000-000000000001
```

The first request returns **422**.

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "field": "body.email",
        "code": "invalid_format",
        "message": "Invalid format"
      }
    ]
  },
  "requestId": "example-validation"
}
```

On an empty instance the second request returns **404**.

```json
{
  "success": false,
  "error": { "code": "USER_NOT_FOUND", "message": "User not found" },
  "requestId": "example-missing"
}
```

## How it works

Application middleware sets request correlation, registers a completion log, and parses JSON. Router middleware records the route template and passes schema-validated values to controllers. The service implements user operations, and the in-memory repository checks email uniqueness. Unmatched routes and exceptions flow through one four-argument error handler. [Architecture](docs/architecture.md) · [Request lifecycle](docs/request-lifecycle.md) · [Error flow](docs/error-handling-flow.md)

`AppError` subclasses carry an HTTP status, stable code, public message, category, and optional cause or validation details. The handler serializes approved fields and maps unexpected errors to a generic 500. Malformed JSON receives 400. Parsed data that violates the API schema receives 422. [API contract and status codes](docs/api-contract.md)

Request logs use an allowlist of structured fields. They omit bodies, query strings, authorization headers, raw URLs, exception messages and stacks. Error responses include a request ID, and writes use a 16 KiB JSON parser limit.

## Verification

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
```

Vitest runs unit and Supertest integration tests with strict unhandled-rejection handling. Each app gets its own repository. CI runs the same commands on Node 24 and 26.

## Scope and interview practice

State is process-local and resets on restart. The single-process uniqueness check needs a database uniqueness constraint in a concurrent, durable system. The health route reports liveness only. Background work is best-effort and can disappear on restart. The service omits authentication and rate limiting by design.

Use the [debugging lab](docs/debugging-scenarios.md) to practice tracing a 422 versus a 500, and explain how Express 5 handles an awaited failure compared with a detached callback. Continue with the [interview questions](docs/interview-questions.md), [revision cheatsheet](docs/revision-cheatsheet.md), and [learning checklist](docs/learning-progress.md).
