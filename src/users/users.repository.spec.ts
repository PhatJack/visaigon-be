import { UsersRepository } from './users.repository.js';

describe('UsersRepository.listAdmin', () => {
  it('shares search and role filters with the count and applies stable pagination', async () => {
    const list = {
      from: vi.fn(),
      where: vi.fn(),
      orderBy: vi.fn(),
      limit: vi.fn(),
      offset: vi.fn(),
    };
    list.from.mockReturnValue(list);
    list.where.mockReturnValue(list);
    list.orderBy.mockReturnValue(list);
    list.limit.mockReturnValue(list);
    list.offset.mockResolvedValue([]);
    const count = { from: vi.fn(), where: vi.fn() };
    count.from.mockReturnValue(count);
    count.where.mockResolvedValue([{ total: 21 }]);
    const repository = new UsersRepository({
      select: vi.fn().mockReturnValueOnce(list).mockReturnValueOnce(count),
    } as never);
    await expect(
      repository.listAdmin({
        page: 3,
        limit: 10,
        search: 'jack',
        role: 'admin',
      }),
    ).resolves.toEqual({ items: [], total: 21 });
    expect(list.where.mock.calls[0][0]).toBe(count.where.mock.calls[0][0]);
    expect(list.offset).toHaveBeenCalledWith(20);
    expect(list.orderBy.mock.calls[0]).toHaveLength(2);
  });
});
