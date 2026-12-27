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

describe('RestaurantsRepository.listAdminPage', () => {
  it('orders by most recently updated before paginating, with a stable ID tie-breaker', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    const repository = new RestaurantsRepository(drizzle({ query } as never));

    await repository.listAdminPage(2, 10, '', 'all');

    expect(query.mock.calls[0][0].text).toMatch(
      /order by "restaurants"\."updated_at" desc, "restaurants"\."id" asc limit \$\d+ offset \$\d+/i,
    );
  });
});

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

  it.each([
    { mode: 'without coordinates', coordinates: {}, distanceFields: [] },
    {
      mode: 'with coordinates',
      coordinates: { latitude: 10.7769, longitude: 106.6983 },
      distanceFields: ['distanceKm'],
    },
  ])('selects the public list fields and paginates $mode', async ({ coordinates, distanceFields }) => {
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

    const query = restaurantListSchema.parse({ page: 4, limit: 10, ...coordinates });
    await expect(repository.listPaginated(4, 10, query)).resolves.toEqual({
      items,
      total: 23,
    });

    expect(Object.keys(db.select.mock.calls[1][0])).toEqual([
      'id', 'name', 'slug', 'description', 'address', 'minPrice', 'maxPrice',
      'latitude', 'longitude', 'coverImageUrl', ...distanceFields,
    ]);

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
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(coverQuery)
        .mockReturnValueOnce(detailQuery),
    };
    return {
      repository: new RestaurantsRepository(db as never),
      detailQuery,
      db,
    };
  }

  it('returns menu items in the core query without a subsequent database round trip', async () => {
    const menuItems = [{ id: 'menu-item', name: 'Món ăn' }];
    const { repository, detailQuery, db } = setup([
      { id: 'restaurant-id', slug: 'restaurant-slug', menuItems },
    ]);
    await expect(repository.findBySlug('restaurant-slug')).resolves.toEqual({
      id: 'restaurant-id',
      slug: 'restaurant-slug',
      menuItems,
    });
    expect(
      new PgDialect().sqlToQuery(detailQuery.where.mock.calls[0][0]).params,
    ).toEqual(['restaurant-slug', true]);
    // The first select builds the cover subquery; only the second is executed.
    expect(db.select).toHaveBeenCalledTimes(2);
    const projection = db.select.mock.calls[1][0] as { menuItems: Parameters<PgDialect['sqlToQuery']>[0] };
    const menuSql = new PgDialect().sqlToQuery(projection.menuItems).sql;
    expect(menuSql).toContain('json_agg');
    expect(menuSql).toContain("'restaurantId'");
    expect(menuSql).toContain("'[]'::json");
    expect(menuSql).toContain('"restaurant_menu_items"."restaurant_id" = "restaurants"."id"');
  });

  it('returns null without querying menu items when the slug is missing', async () => {
    const { repository, db } = setup([]);
    await expect(repository.findBySlug('missing')).resolves.toBeNull();
    expect(db.select).toHaveBeenCalledTimes(2);
  });
});

describe('RestaurantsRepository.findExtrasBySlug', () => {
  it('preserves outer restaurant correlation in the final SQL sent to PostgreSQL', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    const repo = new RestaurantsRepository(drizzle({ query } as never));
    await repo.findBySlug('quan-thu');
    await repo.findExtrasBySlug('quan-thu');
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0][0].text).toContain('where "restaurant_id" = "restaurants"."id"');
    expect(query.mock.calls[1][0].text.match(/where "restaurant_id" = "restaurants"\."id"/g)).toHaveLength(3);
  });
  it('loads public extras in a single query and keeps relations independent', async () => {
    const extras = { tags: [], amenities: [], categories: [] };
    const query = createQueryBuilder([], 'offset');
    query.limit.mockResolvedValue([extras]);
    const db = { select: vi.fn().mockReturnValue(query) };
    const repo = new RestaurantsRepository(db as never);
    expect(await repo.findExtrasBySlug('quan-thu')).toEqual(extras);
    expect(db.select).toHaveBeenCalledTimes(1);
    expect(new PgDialect().sqlToQuery(query.where.mock.calls[0][0]).params).toEqual(['quan-thu', true]);
    const projection = db.select.mock.calls[0][0];
    const dialect = new PgDialect();
    expect(dialect.sqlToQuery(projection.tags).params).toEqual(['TAG']);
    expect(dialect.sqlToQuery(projection.amenities).params).toEqual(['AMENITY']);
    expect(dialect.sqlToQuery(projection.categories).sql).not.toContain('"restaurants_catalogs"');
    expect(dialect.sqlToQuery(projection.tags).sql).not.toContain('"restaurant_categories"');
  });
});
