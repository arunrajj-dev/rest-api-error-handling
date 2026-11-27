import { z } from 'zod';

export function readEnvironment(env: NodeJS.ProcessEnv = process.env) {
  return z
    .object({
      NODE_ENV: z
        .enum(['development', 'test', 'production'])
        .default('production'),
      PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    })
    .parse(env);
}

export type Mode = ReturnType<typeof readEnvironment>['NODE_ENV'];
