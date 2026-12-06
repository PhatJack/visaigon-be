import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { restaurantTags, restaurants } from '../db/schema.js';

@Injectable()
export class TagsRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async restaurantExists(restaurantId: string) {
    const [restaurant] = await this.db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(eq(restaurants.id, restaurantId))
      .limit(1);
    return !!restaurant;
  }

  list(restaurantId: string) {
    return this.db
      .select({
        id: restaurantTags.id,
        restaurantId: restaurantTags.restaurantId,
        name: restaurantTags.name,
        createdAt: restaurantTags.createdAt,
      })
      .from(restaurantTags)
      .innerJoin(restaurants, eq(restaurantTags.restaurantId, restaurants.id))
      .where(
        and(
          eq(restaurantTags.restaurantId, restaurantId),
          eq(restaurants.isPublished, true),
        ),
      )
      .orderBy(asc(restaurantTags.name));
  }

  listAdmin(restaurantId: string) {
    return this.db
      .select({
        id: restaurantTags.id,
        restaurantId: restaurantTags.restaurantId,
        name: restaurantTags.name,
        createdAt: restaurantTags.createdAt,
      })
      .from(restaurantTags)
      .where(eq(restaurantTags.restaurantId, restaurantId))
      .orderBy(asc(restaurantTags.name));
  }

  async create(restaurantId: string, name: string) {
    const [tag] = await this.db
      .insert(restaurantTags)
      .values({ restaurantId, name })
      .returning();
    return tag;
  }

  async update(id: string, name: string) {
    const [tag] = await this.db
      .update(restaurantTags)
      .set({ name })
      .where(eq(restaurantTags.id, id))
      .returning();
    return tag ?? null;
  }

  async delete(id: string) {
    const [tag] = await this.db
      .delete(restaurantTags)
      .where(eq(restaurantTags.id, id))
      .returning({ id: restaurantTags.id });
    return tag ?? null;
  }
}
