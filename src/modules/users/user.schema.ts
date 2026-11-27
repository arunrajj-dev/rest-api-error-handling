import { z } from 'zod';

const fields = {
  name: z.string().trim().min(1).max(80),
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email())
    .transform((email) => email.toLowerCase()),
};
const params = z.object({ id: z.uuid().transform((id) => id.toLowerCase()) });
const query = z.strictObject({
  limit: z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().max(100))
    .optional(),
});

export const listUserRequest = z.object({ query });
export const userByIdRequest = z.object({ params });
export const createUserRequest = z.object({ body: z.strictObject(fields) });
export const updateUserRequest = z.object({
  params,
  body: z
    .strictObject(fields)
    .partial()
    .refine((body) => Object.keys(body).length > 0),
});
export type UserFields = z.infer<typeof createUserRequest>['body'];
