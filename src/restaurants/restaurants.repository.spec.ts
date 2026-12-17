import { PgDialect } from 'drizzle-orm/pg-core';
import { restaurantListSchema } from './restaurants.schemas.js';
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

    expect(sql).toMatch(
      /"restaurant_images"\."restaurant_id" = "restaurants"\."id"/,
    );
    expect(sql).toMatch(/"is_cover" desc nulls last/i);
    expect(sql).toMatch(
      /"sort_order" asc, "restaurant_images"\."created_at" asc, "restaurant_images"\."id" asc/i,
    );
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

describe('restaurant category search', () => {
  it('filters both rows and count through the separate category links without multiplying restaurants', async () => {
    const categoryId = 'b87c8ff5-02e1-4e66-b8be-d977dd2d2ba4';
    const listQuery = createQueryBuilder([], 'offset');
    const countQuery = createQueryBuilder([{ total: 0 }], 'where');
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(createQueryBuilder([], 'offset'))
        .mockReturnValueOnce(listQuery)
        .mockReturnValueOnce(countQuery),
    };
    const repo = new RestaurantsRepository(db as never);
    await repo.listPaginated(
      1,
      10,
      restaurantListSchema.parse({ categoryIds: categoryId }),
    );
    const where = listQuery.where.mock.calls[0][0];
    const query = new PgDialect().sqlToQuery(where);
    expect(query.sql).toMatch(/exists \(select 1 from "restaurant_categories"/);
    expect(query.sql).not.toContain('catalog');
    expect(query.sql.match(/count\(distinct "categories"\."type"\)/g)).toHaveLength(2);
    expect(query.params).toEqual([true, categoryId, categoryId, categoryId]);
    expect(countQuery.where.mock.calls[0][0]).toBe(where);
  });
});

describe('RestaurantsRepository.findBySlug', () => {
  function setup(rows: unknown[]) {
    const coverQuery = createQueryBuilder([], 'offset');
    const detailQuery = createQueryBuilder([], 'offset');
    detailQuery.limit.mockResolvedValue(rows);
    const menuItems = [{ id: 'menu-item', name: 'Món ăn' }];
    const menuQuery = createQueryBuilder([], 'offset');
    menuQuery.orderBy.mockResolvedValue(menuItems);
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(coverQuery)
        .mockReturnValueOnce(detailQuery)
        .mockReturnValueOnce(menuQuery),
    };
    return {
      repository: new RestaurantsRepository(db as never),
      detailQuery,
      db,
      menuItems,
    };
  }

  it('returns core restaurant and menu items without bundling catalogs', async () => {
    const { repository, detailQuery, menuItems } = setup([
      { id: 'restaurant-id', slug: 'restaurant-slug' },
    ]);
    await expect(repository.findBySlug('restaurant-slug')).resolves.toEqual({
      id: 'restaurant-id',
      slug: 'restaurant-slug',
      menuItems,
    });
    expect(
      new PgDialect().sqlToQuery(detailQuery.where.mock.calls[0][0]).params,
    ).toEqual(['restaurant-slug', true]);
  });

  it('returns null without querying menu items when the slug is missing', async () => {
    const { repository, db } = setup([]);
    await expect(repository.findBySlug('missing')).resolves.toBeNull();
    expect(db.select).toHaveBeenCalledTimes(2);
  });
});
