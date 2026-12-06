import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { restaurantImages, restaurants } from '../db/schema.js';

@Injectable()
export class RestaurantImagesRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async restaurantExists(id: string) {
    const [restaurant] = await this.db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(eq(restaurants.id, id))
      .limit(1);
    return !!restaurant;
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
