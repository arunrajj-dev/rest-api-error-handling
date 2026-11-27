import { randomUUID } from 'node:crypto';
import { NotFoundError } from '../../errors/httpErrors.ts';
import { createUserRepository } from './user.repository.ts';
import type { UserFields } from './user.schema.ts';

export function createUserService(repository = createUserRepository()) {
  function missingUser() {
    return new NotFoundError('User not found', 'USER_NOT_FOUND');
  }

  function get(id: string) {
    const user = repository.find(id);
    if (!user) throw missingUser();
    return user;
  }

  return {
    async list(limit?: number) {
      return repository.list(limit);
    },
    get,
    create(input: UserFields) {
      return repository.save({
        ...input,
        id: randomUUID(),
        createdAt: new Date().toISOString(),
      });
    },
    update(id: string, patch: Partial<UserFields>) {
      return repository.save({ ...get(id), ...patch });
    },
    remove(id: string) {
      if (!repository.remove(id)) throw missingUser();
    },
  };
}
