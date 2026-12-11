import { NotFoundException } from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';

describe('ReviewsService ownership', () => {
  const repository = {
    updateOwned: vi.fn(),
    deleteOwned: vi.fn(),
    listByUser: vi.fn(),
    listForRestaurant: vi.fn(),
    restaurantIsPublished: vi.fn(),
  };
  const context = { requireUser: () => ({ id: 'owner-id' }) };
  const service = new ReviewsService(repository as never, context as never);

  beforeEach(() => vi.clearAllMocks());

  it('returns the backend aggregate with pagination independent of page items', async () => {
    repository.restaurantIsPublished.mockResolvedValue(true);
    repository.listForRestaurant.mockResolvedValue({
      items: [{ rating: 1 }],
      total: 7,
      averageRating: '4.1',
    });
    await expect(
      service.list('restaurant-id', { page: 2, limit: 3 }),
    ).resolves.toEqual({
      items: [{ rating: 1 }],
      averageRating: '4.1',
      meta: { page: 2, limit: 3, total: 7, totalPages: 3 },
    });
    expect(repository.listForRestaurant).toHaveBeenCalledWith('restaurant-id', {
      page: 2,
      limit: 3,
    });
  });

  it('does not expose reviews for an unpublished or missing restaurant', async () => {
    repository.restaurantIsPublished.mockResolvedValue(false);
    await expect(
      service.list('hidden', { page: 1, limit: 3 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.listForRestaurant).not.toHaveBeenCalled();
  });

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

  it('lists the signed-in user reviews with pagination metadata', async () => {
    repository.listByUser.mockResolvedValue({
      items: [{ id: 'review-1' }],
      total: 3,
    });
    await expect(service.listMine({ page: 2, limit: 2 })).resolves.toEqual({
      items: [{ id: 'review-1' }],
      meta: { page: 2, limit: 2, total: 3, totalPages: 2 },
    });
    expect(repository.listByUser).toHaveBeenCalledWith('owner-id', {
      page: 2,
      limit: 2,
    });
  });
});
