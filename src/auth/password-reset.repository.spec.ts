import type { Database } from '../db/database.js';
import { refreshTokenFamilies, users } from '../db/schema.js';
import { PasswordResetRepository } from './password-reset.repository.js';

describe('Password reset transaction', () => {
  function setup(updated: { id: string }[]) {
    const update = vi.fn((_table: unknown) => ({
      set: vi.fn(() => ({
        where: vi.fn(() => ({ returning: async () => updated })),
      })),
    }));
    const db = {
      transaction: vi.fn(
        async (work: (tx: { update: typeof update }) => unknown) =>
          work({ update }),
      ),
    };
    return {
      repository: new PasswordResetRepository(db as unknown as Database),
      update,
      db,
    };
  }

  it('revokes refresh families in the password update transaction', async () => {
    const { repository, update, db } = setup([{ id: 'user' }]);
    expect(
      await repository.replacePassword('user', 'previous-hash', 'new-hash'),
    ).toBe(true);
    expect(db.transaction).toHaveBeenCalledOnce();
    expect(update.mock.calls.map(([table]) => table)).toEqual([
      users,
      refreshTokenFamilies,
    ]);
  });

  it('refuses a stale password hash without revoking another session', async () => {
    const { repository, update } = setup([]);
    expect(
      await repository.replacePassword('user', 'stale-hash', 'new-hash'),
    ).toBe(false);
    expect(update).toHaveBeenCalledOnce();
  });
});
