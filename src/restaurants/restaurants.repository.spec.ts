import { RestaurantsRepository } from './restaurants.repository.js';

function createQueryBuilder<T>(result: T, terminal: 'where' | 'offset') {
  const builder = {
    from: vi.fn(),
    where: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
    offset: vi.fn(),
  };

  builder.from.mockReturnValue(builder);
  builder.where.mockImplementation(() =>
    terminal === 'where' ? Promise.resolve(result) : builder,
  );
  builder.orderBy.mockReturnValue(builder);
  builder.limit.mockReturnValue(builder);
  builder.offset.mockResolvedValue(result);

  return builder;
}

describe('RestaurantsRepository.listPaginated', () => {
  it('uses offset pagination and the same published filter for list and count', async () => {
    const items = [];
    const listQuery = createQueryBuilder(items, 'offset');
    const countQuery = createQueryBuilder([{ total: 23 }], 'where');
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(listQuery)
        .mockReturnValueOnce(countQuery),
    };
    const repository = new RestaurantsRepository(db as never);

    await expect(repository.listPaginated(4, 10)).resolves.toEqual({
      items,
      total: 23,
    });

    expect(listQuery.limit).toHaveBeenCalledWith(10);
    expect(listQuery.offset).toHaveBeenCalledWith(30);
    expect(listQuery.orderBy).toHaveBeenCalledTimes(1);
    expect(listQuery.where.mock.calls[0][0]).toBe(
      countQuery.where.mock.calls[0][0],
    );
  });
});
