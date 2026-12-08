import { NotFoundException } from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';

describe('ReviewsService admin', () => {
  const repository = { listAdmin: vi.fn(), deleteAdmin: vi.fn() };
  const service = new ReviewsService(repository as never, {} as never);
  beforeEach(() => vi.resetAllMocks());
  it('keeps real pagination metadata for an out of range page', async () => {
    repository.listAdmin.mockResolvedValue({ items: [], total: 11 });
    await expect(
      service.listAdmin({ page: 4, limit: 10, search: '', rating: 'all' }),
    ).resolves.toEqual({
      items: [],
      meta: { page: 4, limit: 10, total: 11, totalPages: 2 },
    });
  });
  it('returns not found for an absent review', async () => {
    repository.deleteAdmin.mockResolvedValue(null);
    await expect(service.deleteAdmin('absent')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
