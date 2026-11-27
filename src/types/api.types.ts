export type Issue = { field: string; code: string; message: string };

declare module 'express-serve-static-core' {
  interface Locals {
    requestId: string;
    route?: string;
    input: Record<string, unknown>;
  }
}
