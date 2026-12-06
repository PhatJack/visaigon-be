import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDisk, StorageDisk, type StoredUpload } from '@nestjs/storage';
import { RestaurantImagesRepository } from './restaurant-images.repository.js';

@Injectable()
export class RestaurantImagesService {
  constructor(
    private readonly images: RestaurantImagesRepository,
    @InjectDisk('photos') private readonly photos: StorageDisk,
  ) {}

  async add(restaurantId: string, file: StoredUpload) {
    try {
      if (!(await this.images.restaurantExists(restaurantId))) {
        throw new NotFoundException('Restaurant not found');
      }

      const image = await this.images.create({
        restaurantId,
        storageKey: file.key,
        imageUrl: this.photos.url(file.key),
        isCover: false,
      });

      return { ...image, contentType: file.contentType };
    } catch (error) {
      await this.photos.delete(file.key).catch(() => undefined);
      throw error;
    }
  }
}
