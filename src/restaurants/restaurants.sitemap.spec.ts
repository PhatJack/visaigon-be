import { drizzle } from 'drizzle-orm/node-postgres';
import { RestaurantsRepository } from './restaurants.repository.js';
import { RestaurantsService } from './restaurants.service.js';

describe('restaurant sitemap', () => {
  it('selects only slug and updatedAt, filtering published rows in SQL without joins or a limit', () => {
    const repository = new RestaurantsRepository(drizzle.mock());
    const query = repository.listSitemap().toSQL();

    expect(query.sql).toBe(
      'select "slug", "updated_at" from "restaurants" where "restaurants"."is_published" = $1 order by "restaurants"."slug" asc',
    );
    expect(query.params).toEqual([true]);
  });

  it('maps timestamps to ISO strings and exposes only the two sitemap fields', async () => {
    const repository = {
      listSitemap: vi
        .fn()
        .mockResolvedValue([
          {
            slug: 'quan-thu',
            updatedAt: new Date('2026-12-14T00:00:00Z'),
            name: 'Not part of the response',
          },
        ]),
    };
    const service = new RestaurantsService(repository as never, {} as never);

    await expect(service.listSitemap()).resolves.toEqual([
      { slug: 'quan-thu', updatedAt: '2026-12-14T00:00:00.000Z' },
    ]);
  });

  it('returns an empty list when there are no published restaurants', async () => {
    const repository = { listSitemap: vi.fn().mockResolvedValue([]) };
    const service = new RestaurantsService(repository as never, {} as never);
    await expect(service.listSitemap()).resolves.toEqual([]);
  });
});
