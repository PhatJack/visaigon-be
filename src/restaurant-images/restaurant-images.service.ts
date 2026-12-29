import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDisk, StorageDisk, type StoredUpload } from '@nestjs/storage';
import { createRestaurantSchema } from '../restaurants/restaurants.schemas.js';
import { RestaurantImagesRepository } from './restaurant-images.repository.js';

@Injectable()
export class RestaurantImagesService {
  constructor(
    private readonly images: RestaurantImagesRepository,
    @InjectDisk('photos') private readonly photos: StorageDisk,
  ) {}

  async list(restaurantId: string) {
    if (!(await this.images.publishedRestaurantExists(restaurantId))) {
      throw new NotFoundException('Restaurant not found');
    }
    return this.images.listPublished(restaurantId);
  }

  async uploadFolder(restaurantId: string) {
    const slug = await this.images.findRestaurantSlug(restaurantId);
    if (slug === undefined) throw new NotFoundException('Restaurant not found');
    if (
      !createRestaurantSchema.shape.slug.safeParse(slug).success ||
      slug !== slug.trim()
    ) {
      throw new BadRequestException('Invalid restaurant slug');
    }
    return `restaurants/${slug}`;
  }

  async add(restaurantId: string, file: StoredUpload) {
    try {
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
