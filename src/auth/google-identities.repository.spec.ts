import type { Database } from '../db/database.js';
import { GoogleEmailConflictError, GoogleIdentitiesRepository } from './google-identities.repository.js';

describe('Google identity account resolution', () => {
  const account = { subject: 'subject', email: 'reader@example.com', displayName: 'Reader' };

  function setup(selectResults: unknown[][], insertResults: unknown[][] = []) {
    const tx = {
      select: vi.fn(() => ({ from: () => ({ where: () => ({ limit: async () => selectResults.shift() ?? [] }) }) })),
      insert: vi.fn(() => ({ values: vi.fn(() => ({
        onConflictDoNothing: () => ({ returning: async () => insertResults.shift() ?? [] }),
      })) })),
    };
    const db = { transaction: vi.fn(async (work: (value: typeof tx) => unknown) => work(tx)) };
    return { repository: new GoogleIdentitiesRepository(db as unknown as Database), tx, db };
  }

  it('uses the linked identity even when the Google email has changed', async () => {
    const { repository, tx } = setup([[{ userId: 'existing' }]]);
    expect(await repository.resolveUser(account)).toBe('existing');
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('creates the user and identity in the same transaction', async () => {
    const { repository, tx, db } = setup([[]], [[{ id: 'new-user' }]]);
    expect(await repository.resolveUser(account)).toBe('new-user');
    expect(db.transaction).toHaveBeenCalledOnce();
    expect(tx.insert).toHaveBeenCalledTimes(2);
    expect(tx.insert.mock.results[1].value.values).toHaveBeenCalledWith({ userId: 'new-user', provider: 'google', providerUserId: 'subject' });
  });

  it('does not attach Google to a pre-existing password account by email', async () => {
    const { repository, tx } = setup([[], []], [[]]);
    await expect(repository.resolveUser(account)).rejects.toBeInstanceOf(GoogleEmailConflictError);
    expect(tx.insert).toHaveBeenCalledOnce();
  });

  it('reuses a concurrently created identity after an email conflict', async () => {
    const { repository, tx } = setup([[], [{ userId: 'concurrent-user' }]], [[]]);
    expect(await repository.resolveUser(account)).toBe('concurrent-user');
    expect(tx.insert).toHaveBeenCalledOnce();
  });
});
