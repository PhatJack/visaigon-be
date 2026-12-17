import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, count, eq, ilike, sql } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { measureQuery } from '../db/measure-query.js';
import { categories, restaurantCategories, restaurants } from '../db/schema.js';
import type { CategoryInput, CategoryQuery } from './categories.schemas.js';

@Injectable()
export class CategoriesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  listDishCategories() {
    return measureQuery('categories.listDishCategories', () =>
      this.db
        .select({
          id: categories.id,
          type: categories.type,
          label: categories.label,
          slug: categories.slug,
          image: categories.image,
        })
        .from(categories)
        .where(eq(categories.type, 'DISH'))
        .orderBy(asc(categories.label), asc(categories.id)),
    );
  }

  async listCategories({ page, limit, search, type }: CategoryQuery) {
    const where = and(
      type ? eq(categories.type, type) : undefined,
      search
        ? ilike(categories.label, `%${search.replace(/[\\%_]/g, '\\$&')}%`)
        : undefined,
    );
    const [items, [result]] = await Promise.all([
      this.db
        .select({
          id: categories.id,
          type: categories.type,
          label: categories.label,
          slug: categories.slug,
          image: categories.image,
          createdAt: categories.createdAt,
          updatedAt: categories.updatedAt,
          restaurantCount: sql<number>`(select count(*)::int from ${restaurantCategories} where ${restaurantCategories.categoryId} = ${categories.id})`,
        })
        .from(categories)
        .where(where)
        .orderBy(asc(categories.label), asc(categories.id))
        .limit(limit)
        .offset((page - 1) * limit),
      this.db.select({ total: count() }).from(categories).where(where),
    ]);
    return { items, total: result?.total ?? 0 };
  }

  async createCategory(data: CategoryInput) {
    const [row] = await this.db.insert(categories).values(data).returning();
    return row;
  }

  async updateCategory(id: string, data: CategoryInput) {
    const [row] = await this.db
      .update(categories)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(categories.id, id))
      .returning();
    return row ?? null;
  }

  async deleteCategory(id: string) {
    const [row] = await this.db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning();
    return row ?? null;
  }

  listRestaurantCategories(id: string, published: boolean) {
    return this.db
      .select({
        id: categories.id,
        type: categories.type,
        restaurantId: restaurantCategories.restaurantId,
        label: categories.label,
        slug: categories.slug,
        image: categories.image,
      })
      .from(restaurantCategories)
      .innerJoin(categories, eq(categories.id, restaurantCategories.categoryId))
      .innerJoin(
        restaurants,
        eq(restaurants.id, restaurantCategories.restaurantId),
      )
      .where(
        and(
          eq(restaurantCategories.restaurantId, id),
          published ? eq(restaurants.isPublished, true) : undefined,
        ),
      )
      .orderBy(asc(categories.label), asc(categories.id));
  }

  async attachCategory(restaurantId: string, categoryId: string) {
    // Foreign keys validate both IDs; the composite key prevents duplicate links.
    const [row] = await this.db
      .insert(restaurantCategories)
      .values({ restaurantId, categoryId })
      .returning();
    return row;
  }

  async detachCategory(restaurantId: string, categoryId: string) {
    const [row] = await this.db
      .delete(restaurantCategories)
      .where(
        and(
          eq(restaurantCategories.restaurantId, restaurantId),
          eq(restaurantCategories.categoryId, categoryId),
        ),
      )
      .returning();
    return row ?? null;
  }
}
