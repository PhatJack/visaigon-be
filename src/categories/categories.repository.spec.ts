import { drizzle } from 'drizzle-orm/node-postgres';
import { CategoriesRepository } from './categories.repository.js';

describe('standalone categories queries', () => {
  it('fetches all dish categories in SQL without pagination or unrelated search options', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    const repo = new CategoriesRepository(drizzle({ query } as never));
    expect(await repo.listDishCategories()).toEqual([]);
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0][1]).toEqual(['DISH']);
    const sql = query.mock.calls[0][0].text;
    expect(sql).toContain('"categories"."type" = $1');
    expect(sql).toContain(
      'order by "categories"."label" asc, "categories"."id" asc',
    );
    expect(sql).not.toMatch(/limit|offset|join|restaurant_count/i);
  });
  const id = 'b87c8ff5-02e1-4e66-b8be-d977dd2d2ba4';
  it('uses category tables and restricts public results to published restaurants', () => {
    const repo = new CategoriesRepository(drizzle.mock());
    const query = repo.listRestaurantCategories(id, true).toSQL();
    expect(query.sql).toContain('"restaurant_categories"');
    expect(query.sql).toContain('"categories"');
    expect(query.sql).toContain('"categories"."type"');
    expect(query.sql).toContain('"is_published"');
    expect(query.sql).not.toContain('catalog');
    expect(query.sql).not.toContain('"icon"');
    expect(query.params).toEqual([id, true]);
  });
  it('allows admin to read categories for unpublished restaurants', () => {
    const repo = new CategoriesRepository(drizzle.mock());
    const query = repo.listRestaurantCategories(id, false).toSQL();
    expect(query.sql).not.toContain('"is_published"');
    expect(query.params).toEqual([id]);
  });
});
