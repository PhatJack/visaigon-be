import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createPaginatedResponse } from '../common/pagination/pagination.utils.js';
import type { PaginatedResponse } from '../common/pagination/pagination.types.js';
import { RestaurantsRepository } from './restaurants.repository.js';
import { InjectDisk, StorageDisk } from '@nestjs/storage';
import type {
  RestaurantSitemapItem,
  RestaurantWithCoverImage,
} from './restaurants.types.js';
import type {
  CreateRestaurant,
  RestaurantAdminListQuery,
  RestaurantAdminPageQuery,
  RestaurantListQuery,
  UpdateRestaurant,
} from './restaurants.schemas.js';

@Injectable()
export class RestaurantsService {
  constructor(private readonly restaurants: RestaurantsRepository, @InjectDisk('photos') private readonly photos: StorageDisk) {}

  async listSitemap(): Promise<RestaurantSitemapItem[]> {
    const restaurants = await this.restaurants.listSitemap();
    return restaurants.map(({ slug, updatedAt }) => ({
      slug,
      updatedAt: updatedAt.toISOString(),
    }));
  }

  list(query: RestaurantAdminListQuery, admin = false) {
    return this.restaurants.list(query.limit, query.after, !admin);
  }

  async listAdminPage(query: RestaurantAdminPageQuery) {
    const { items, total } = await this.restaurants.listAdminPage(query.page, query.limit, query.search, query.status);
    return createPaginatedResponse(items, query.page, query.limit, total);
  }

  async listPaginated(
    query: RestaurantListQuery,
  ): Promise<PaginatedResponse<RestaurantWithCoverImage>> {
    const { items, total } = await this.restaurants.listPaginated(
      query.page,
      query.limit,
      query,
    );
    return createPaginatedResponse(items, query.page, query.limit, total);
  }

  searchOptions() {
    return this.restaurants.searchOptions();
  }

  listRandomWardsWithRestaurants() {
    return this.restaurants.listRandomWardsWithRestaurants(7);
  }

  async findBySlug(slug: string, admin = false) {
    const restaurant = await this.restaurants.findBySlug(slug, !admin);
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return restaurant;
  }

  async findExtrasBySlug(slug: string) {
    const extras = await this.restaurants.findExtrasBySlug(slug);
    if (!extras) throw new NotFoundException('Restaurant not found');
    return extras;
  }

  async findAdminById(id: string) {
    const restaurant = await this.restaurants.findAdminById(id);
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return restaurant;
  }

  async create(input: CreateRestaurant) {
    try {
      return await this.restaurants.create(input);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Restaurant slug already exists');
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateRestaurant) {
    try {
      const restaurant = await this.restaurants.update(id, input);
      if (!restaurant) throw new NotFoundException('Restaurant not found');
      return restaurant;
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Restaurant slug already exists');
      }
      throw error;
    }
  }

  async delete(id: string) {
    if (!(await this.restaurants.findById(id))) throw new NotFoundException('Restaurant not found');
    for (const image of await this.restaurants.listImageKeys(id)) {
      if (image.storageKey) await this.photos.delete(image.storageKey);
    }
    if (!(await this.restaurants.delete(id))) {
      throw new NotFoundException('Restaurant not found');
    }
  }

  private isUniqueViolation(error: unknown) {
    let current: unknown = error;
    while (current && typeof current === 'object') {
      if ('code' in current && current.code === '23505') return true;
      current = 'cause' in current ? current.cause : undefined;
    }
    return false;
  }
}
