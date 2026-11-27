# Learning progress

Use this checklist while running the API and reading tests.

- [ ] Explain the status of each CRUD response, including 400, 422, and 409.
- [ ] Draw the middleware stack and trace both kinds of `next` calls.
- [ ] Explain the error classes and distinguish client, operational, and programming failures.
- [ ] Follow parser, validation, service, and fallback errors into the central handler.
- [ ] Run all three async demo modes and compare the client result with the logs.
- [ ] Add a local schema constraint and observe the runtime response.
- [ ] Verify a failed duplicate patch leaves both records unchanged.
- [ ] Compare the envelope with RFC 9457 and explain HEAD and 204 responses.
- [ ] Trace one request ID across the error and completion events.
- [ ] Try a malformed JSON request and inspect the response and logs for input leakage.
- [ ] Work through every debugging exercise, including the partial response fixture.
- [ ] Run Vitest, type checking, lint, and formatting from a clean install.
