import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  restaurantFavourites,
  restaurantImages,
  restaurants,
  reviews,
} from '../db/schema.js';

@Injectable()
export class FavouritesRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async exists(userId: string, restaurantId: string) {
    const [item] = await this.db
      .select({ restaurantId: restaurantFavourites.restaurantId })
      .from(restaurantFavourites)
      .where(
        and(
          eq(restaurantFavourites.userId, userId),
          eq(restaurantFavourites.restaurantId, restaurantId),
        ),
      )
      .limit(1);
    return !!item;
  }

  async restaurantExists(restaurantId: string) {
    const [restaurant] = await this.db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(
        and(
          eq(restaurants.id, restaurantId),
          eq(restaurants.isPublished, true),
        ),
      )
      .limit(1);
    return !!restaurant;
  }

  list(userId: string) {
    return this.db
      .select({
        restaurantId: restaurantFavourites.restaurantId,
        createdAt: restaurantFavourites.createdAt,
        restaurant: restaurants,
        coverImageUrl: sql<string | null>`(
          select ${restaurantImages.imageUrl} from ${restaurantImages}
          where ${restaurantImages.restaurantId} = ${restaurants.id}
          order by ${restaurantImages.isCover} desc, ${restaurantImages.sortOrder}, ${restaurantImages.createdAt}, ${restaurantImages.id}
          limit 1
        )`,
        averageRating: sql<number | null>`(
          select round(avg(${reviews.rating})::numeric, 1)::float
          from ${reviews} where ${reviews.restaurantId} = ${restaurants.id}
        )`,
        reviewCount: sql<number>`(
          select count(*)::int from ${reviews} where ${reviews.restaurantId} = ${restaurants.id}
        )`,
      })
      .from(restaurantFavourites)
      .innerJoin(
        restaurants,
        eq(restaurantFavourites.restaurantId, restaurants.id),
      )
      .where(
        and(
          eq(restaurantFavourites.userId, userId),
          eq(restaurants.isPublished, true),
        ),
      )
      .orderBy(asc(restaurantFavourites.createdAt));
  }

  async add(userId: string, restaurantId: string) {
    const [item] = await this.db
      .insert(restaurantFavourites)
      .values({ userId, restaurantId })
      .onConflictDoNothing()
      .returning();
    if (item) return item;
    const [existing] = await this.db
      .select()
      .from(restaurantFavourites)
      .where(
        and(
          eq(restaurantFavourites.userId, userId),
          eq(restaurantFavourites.restaurantId, restaurantId),
        ),
      )
      .limit(1);
    return existing ?? null;
  }

  async remove(userId: string, restaurantId: string) {
    const [item] = await this.db
      .delete(restaurantFavourites)
      .where(
        and(
          eq(restaurantFavourites.userId, userId),
          eq(restaurantFavourites.restaurantId, restaurantId),
        ),
      )
      .returning({ restaurantId: restaurantFavourites.restaurantId });
    return item ?? null;
  }
}
