import { PgDialect } from 'drizzle-orm/pg-core';
import { ReviewsRepository } from './reviews.repository.js';
import { restaurantReviewsQuerySchema } from './reviews.schemas.js';

function queryBuilder(result: unknown[]) {
  const builder = {
    from: vi.fn(),
    innerJoin: vi.fn(),
    where: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
    offset: vi.fn(),
    then: Promise.resolve(result).then.bind(Promise.resolve(result)),
  };
  for (const method of [
    'from',
    'innerJoin',
    'where',
    'orderBy',
    'limit',
    'offset',
  ] as const) {
    builder[method].mockReturnValue(builder);
  }
  return builder;
}

describe('restaurant review pagination', () => {
  it('defaults to three reviews and rejects invalid pages or oversized lists', () => {
    expect(restaurantReviewsQuerySchema.parse({})).toEqual({
      page: 1,
      limit: 3,
    });
    expect(
      restaurantReviewsQuerySchema.parse({ page: '2', limit: '3' }),
    ).toEqual({ page: 2, limit: 3 });
    for (const input of [{ page: 0 }, { page: 1.5 }, { limit: 4 }]) {
      expect(restaurantReviewsQuerySchema.safeParse(input).success).toBe(false);
    }
  });

  it('limits only the review rows while aggregating all published reviews', async () => {
    const items = [{ id: 'review-on-page-two', rating: 1 }];
    const rows = queryBuilder(items);
    const summary = queryBuilder([{ total: 7, averageRating: '4.1' }]);
    const db = {
      select: vi.fn().mockReturnValueOnce(rows).mockReturnValueOnce(summary),
    };

    await expect(
      new ReviewsRepository(db as never).listForRestaurant('restaurant-id', {
        page: 2,
        limit: 3,
      }),
    ).resolves.toEqual({
      items,
      total: 7,
      averageRating: '4.1',
    });
    expect(rows.limit).toHaveBeenCalledWith(3);
    expect(rows.offset).toHaveBeenCalledWith(3);
    expect(summary.limit).not.toHaveBeenCalled();
    expect(summary.offset).not.toHaveBeenCalled();
    const dialect = new PgDialect();
    expect(
      dialect.sqlToQuery(db.select.mock.calls[1][0].averageRating).sql,
    ).toMatch(/round\(avg\("reviews"\."rating"\), 1\)::text/);
    expect(summary.where.mock.calls[0][0]).toBe(rows.where.mock.calls[0][0]);
    expect(dialect.sqlToQuery(rows.where.mock.calls[0][0]).params).toEqual([
      'restaurant-id',
      true,
    ]);
    expect(rows.orderBy.mock.calls[0]).toHaveLength(2);
  });

  it('returns a null rating for a restaurant without reviews', async () => {
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(queryBuilder([]))
        .mockReturnValueOnce(queryBuilder([{ total: 0, averageRating: null }])),
    };
    await expect(
      new ReviewsRepository(db as never).listForRestaurant('restaurant-id', {
        page: 1,
        limit: 3,
      }),
    ).resolves.toEqual({
      items: [],
      total: 0,
      averageRating: null,
    });
  });
});
