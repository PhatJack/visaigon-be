import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { and, asc, desc, eq } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { restaurantImages, restaurants } from '../db/schema.js';

@Injectable()
export class RestaurantImagesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findRestaurantSlug(id: string) {
    const [restaurant] = await this.db
      .select({ slug: restaurants.slug })
      .from(restaurants)
      .where(eq(restaurants.id, id))
      .limit(1);
    return restaurant?.slug;
  }

  async publishedRestaurantExists(id: string) {
    const [restaurant] = await this.db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(and(eq(restaurants.id, id), eq(restaurants.isPublished, true)))
      .limit(1);
    return !!restaurant;
  }

  listPublished(restaurantId: string) {
    return this.db
      .select({
        id: restaurantImages.id,
        restaurantId: restaurantImages.restaurantId,
        imageUrl: restaurantImages.imageUrl,
        altText: restaurantImages.altText,
        sortOrder: restaurantImages.sortOrder,
        isCover: restaurantImages.isCover,
        createdAt: restaurantImages.createdAt,
      })
      .from(restaurantImages)
      .innerJoin(restaurants, eq(restaurantImages.restaurantId, restaurants.id))
      .where(
        and(
          eq(restaurantImages.restaurantId, restaurantId),
          eq(restaurants.isPublished, true),
        ),
      )
      .orderBy(
        desc(restaurantImages.isCover),
        asc(restaurantImages.sortOrder),
        asc(restaurantImages.createdAt),
        asc(restaurantImages.id),
      );
  }

  async create(values: typeof restaurantImages.$inferInsert) {
    const [image] = await this.db
      .insert(restaurantImages)
      .values(values)
      .returning({
        id: restaurantImages.id,
        restaurantId: restaurantImages.restaurantId,
        imageUrl: restaurantImages.imageUrl,
        createdAt: restaurantImages.createdAt,
      });
    return image;
  }
}
