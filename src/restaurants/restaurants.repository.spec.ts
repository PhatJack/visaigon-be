import { RestaurantsRepository } from './restaurants.repository.js';
import { drizzle } from 'drizzle-orm/node-postgres';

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
  it('builds a correlated cover image query with a stable fallback order', () => {
    const repository = new RestaurantsRepository(drizzle.mock());
    const { sql } = repository.list(10).toSQL();

    expect(sql).toMatch(/"restaurant_images"\."restaurant_id" = "restaurants"\."id"/);
    expect(sql).toMatch(/"is_cover" desc nulls last/i);
    expect(sql).toMatch(/"sort_order" asc, "restaurant_images"\."created_at" asc, "restaurant_images"\."id" asc/i);
    expect(sql).toMatch(/limit \$1\)/i);
  });

  it('uses offset pagination and the same published filter for list and count', async () => {
    const items = [];
    const coverQuery = createQueryBuilder([], 'offset');
    const listQuery = createQueryBuilder(items, 'offset');
    const countQuery = createQueryBuilder([{ total: 23 }], 'where');
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(coverQuery)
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
