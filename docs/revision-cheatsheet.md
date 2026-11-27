# Revision cheatsheet

| Situation                              | Decision                                           |
| -------------------------------------- | -------------------------------------------------- |
| HTTP payload cannot be decoded         | Return 400 with a stable parse code                |
| Decoded input violates constraints     | Return 422 with fixed field messages               |
| Valid ID has no record                 | Return resource 404                                |
| Email exists for another user          | Return 409 from the uniqueness check               |
| Expected dependency outage             | Return 503 and correlate to a dependency event     |
| Unknown exception                      | Return generic 500 and log a stable category       |
| Returned Promise rejects               | Express 5 forwards to the error middleware         |
| Detached, request-bound callback fails | Catch locally and call `next(error)`               |
| Detached background work fails         | Catch locally and log with the captured request ID |
| Response headers sent                  | Delegate to Express so it can close the connection |

Remember the dispatch order **ID → logger → parser → router → 404 → error handler**. Check method and status at the HTTP boundary with Supertest. Instantiate a new app per test for isolated data.
