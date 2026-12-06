import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { and, asc, eq, gt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { restaurants } from '../db/schema.js';

@Injectable()
export class RestaurantsRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  list(limit: number, after?: string, publishedOnly = true) {
    const conditions = [];
    if (publishedOnly) conditions.push(eq(restaurants.isPublished, true));
    if (after) conditions.push(gt(restaurants.id, after));
    return this.db
      .select()
      .from(restaurants)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(asc(restaurants.id))
      .limit(limit);
  }

  async findBySlug(slug: string, publishedOnly = true) {
    const [restaurant] = await this.db
      .select()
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
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, id))
      .limit(1);
    return restaurant ?? null;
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
}
