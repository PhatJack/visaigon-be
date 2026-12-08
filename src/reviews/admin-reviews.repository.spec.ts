import { ReviewsRepository } from './reviews.repository.js';

describe('ReviewsRepository.listAdmin', () => {
  it('applies the same filters and joins to the list and count', async () => {
    const list = {
      from: vi.fn(),
      innerJoin: vi.fn(),
      where: vi.fn(),
      orderBy: vi.fn(),
      limit: vi.fn(),
      offset: vi.fn(),
    };
    list.from.mockReturnValue(list);
    list.innerJoin.mockReturnValue(list);
    list.where.mockReturnValue(list);
    list.orderBy.mockReturnValue(list);
    list.limit.mockReturnValue(list);
    list.offset.mockResolvedValue([]);
    const count = { from: vi.fn(), innerJoin: vi.fn(), where: vi.fn() };
    count.from.mockReturnValue(count);
    count.innerJoin.mockReturnValue(count);
    count.where.mockResolvedValue([{ total: 21 }]);
    const repo = new ReviewsRepository({
      select: vi.fn().mockReturnValueOnce(list).mockReturnValueOnce(count),
    } as never);
    await expect(
      repo.listAdmin({ page: 3, limit: 10, search: 'test', rating: '5' }),
    ).resolves.toEqual({ items: [], total: 21 });
    expect(list.where.mock.calls[0][0]).toBe(count.where.mock.calls[0][0]);
    expect(list.innerJoin).toHaveBeenCalledTimes(2);
    expect(count.innerJoin).toHaveBeenCalledTimes(2);
    expect(list.offset).toHaveBeenCalledWith(20);
    expect(list.orderBy.mock.calls[0]).toHaveLength(2);
  });
});
