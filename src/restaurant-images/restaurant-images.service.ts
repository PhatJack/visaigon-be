import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDisk, StorageDisk, type StoredUpload } from '@nestjs/storage';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { restaurantImages, restaurants } from '../db/schema.js';

@Injectable()
export class RestaurantImagesService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    @InjectDisk('photos') private readonly photos: StorageDisk,
  ) {}

  async add(restaurantId: string, file: StoredUpload) {
    try {
      const [restaurant] = await this.db
        .select({ id: restaurants.id })
        .from(restaurants)
        .where(eq(restaurants.id, restaurantId))
        .limit(1);

      if (!restaurant) {
        throw new NotFoundException('Restaurant not found');
      }

      const [image] = await this.db
        .insert(restaurantImages)
        .values({
          restaurantId,
          storageKey: file.key,
          imageUrl: this.photos.url(file.key),
          isCover: false,
        })
        .returning({
          id: restaurantImages.id,
          restaurantId: restaurantImages.restaurantId,
          imageUrl: restaurantImages.imageUrl,
          createdAt: restaurantImages.createdAt,
        });

      return { ...image, contentType: file.contentType };
    } catch (error) {
      await this.photos.delete(file.key).catch(() => undefined);
      throw error;
    }
  }
}
