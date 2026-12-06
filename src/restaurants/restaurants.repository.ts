import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { and, asc, count, eq, getTableColumns, gt, ilike, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { restaurantImages, restaurants } from '../db/schema.js';

@Injectable()
export class RestaurantsRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async listAdminPage(page: number, limit: number, search: string, status: 'all' | 'published' | 'draft') {
    const conditions = [];
    if (search) conditions.push(ilike(restaurants.name, `%${search.replace(/[\\%_]/g, '\\$&')}%`));
    if (status !== 'all') conditions.push(eq(restaurants.isPublished, status === 'published'));
    const where = and(...conditions);
    const [items, [result]] = await Promise.all([
      this.db.select(this.restaurantWithCoverImage()).from(restaurants).where(where).orderBy(asc(restaurants.id)).limit(limit).offset((page - 1) * limit),
      this.db.select({ total: count() }).from(restaurants).where(where),
    ]);
    return { items, total: result?.total ?? 0 };
  }

  list(limit: number, after?: string, publishedOnly = true) {
    const conditions = [];
    if (publishedOnly) conditions.push(eq(restaurants.isPublished, true));
    if (after) conditions.push(gt(restaurants.id, after));
    return this.db
      .select(this.restaurantWithCoverImage())
      .from(restaurants)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(asc(restaurants.id))
      .limit(limit);
  }

  async listPaginated(page: number, limit: number) {
    const conditions = [eq(restaurants.isPublished, true)];
    const where = and(...conditions);
    const offset = (page - 1) * limit;

    const [items, [countResult]] = await Promise.all([
      this.db
        .select(this.restaurantWithCoverImage())
        .from(restaurants)
        .where(where)
        .orderBy(asc(restaurants.id))
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(restaurants).where(where),
    ]);

    return { items, total: countResult?.total ?? 0 };
  }

  async findBySlug(slug: string, publishedOnly = true) {
    const [restaurant] = await this.db
      .select(this.restaurantWithCoverImage())
      .from(restaurants)
      .where(
        and(
          eq(restaurants.slug, slug),
          publishedOnly ? eq(restaurants.isPublished, true) : undefined,
        ),
      )
      .limit(1);
    return restaurant ?? null;
  }

  async findById(id: string) {
    const [restaurant] = await this.db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(eq(restaurants.id, id))
      .limit(1);
    return restaurant ?? null;
  }

  async findAdminById(id: string) {
    const [restaurant] = await this.db
      .select(this.restaurantWithCoverImage())
      .from(restaurants)
      .where(eq(restaurants.id, id))
      .limit(1);
    return restaurant ?? null;
  }

  private restaurantWithCoverImage() {
    return {
      ...getTableColumns(restaurants),
      coverImageUrl: sql<string | null>`(
        select ${restaurantImages.imageUrl}
        from ${restaurantImages}
        where ${restaurantImages.restaurantId} = ${restaurants.id}
        order by
          ${restaurantImages.isCover} desc,
          ${restaurantImages.sortOrder} asc,
          ${restaurantImages.createdAt} asc,
          ${restaurantImages.id} asc
        limit 1
      )`,
    };
  }

  async create(values: typeof restaurants.$inferInsert) {
    const [restaurant] = await this.db
      .insert(restaurants)
      .values(values)
      .returning();
    return restaurant;
  }

  async update(id: string, values: Partial<typeof restaurants.$inferInsert>) {
    const [restaurant] = await this.db
      .update(restaurants)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(restaurants.id, id))
      .returning();
    return restaurant ?? null;
  }

  async delete(id: string) {
    const [restaurant] = await this.db
      .delete(restaurants)
      .where(eq(restaurants.id, id))
      .returning({ id: restaurants.id });
    return restaurant ?? null;
  }

  listImageKeys(id: string) {
    return this.db.select({ storageKey: restaurantImages.storageKey }).from(restaurantImages).where(eq(restaurantImages.restaurantId, id));
  }
}
