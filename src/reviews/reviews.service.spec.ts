import { NotFoundException } from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';

describe('ReviewsService ownership', () => {
  const repository = {
    updateOwned: vi.fn(),
    deleteOwned: vi.fn(),
  };
  const context = { requireUser: () => ({ id: 'owner-id' }) };
  const service = new ReviewsService(repository as never, context as never);

  beforeEach(() => vi.clearAllMocks());

  it('scopes updates to the signed-in user and hides another user review', async () => {
    repository.updateOwned.mockResolvedValue(null);
    await expect(
      service.update('review-id', { content: 'updated' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.updateOwned).toHaveBeenCalledWith(
      'review-id',
      'owner-id',
      {
        content: 'updated',
      },
    );
  });

  it('scopes deletion to the signed-in user', async () => {
    repository.deleteOwned.mockResolvedValue(null);
    await expect(service.delete('review-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repository.deleteOwned).toHaveBeenCalledWith(
      'review-id',
      'owner-id',
    );
  });
});
