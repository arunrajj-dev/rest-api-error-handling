import { ConflictError } from '../../errors/httpErrors.ts';
import type { UserFields } from './user.schema.ts';

export type User = UserFields & { id: string; createdAt: string };

export function createUserRepository() {
  const users = new Map<string, User>();
  return {
    list: (limit?: number) => Array.from(users.values()).slice(0, limit),
    find: (id: string) => users.get(id),
    save(user: User) {
      for (const existing of users.values()) {
        if (existing.email === user.email && existing.id !== user.id) {
          throw new ConflictError('Email already in use', 'EMAIL_CONFLICT');
        }
      }
      users.set(user.id, user);
      return user;
    },
    remove: (id: string) => users.delete(id),
  };
}
