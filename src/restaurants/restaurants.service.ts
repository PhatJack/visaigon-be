import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RestaurantsRepository } from './restaurants.repository.js';
import type {
  CreateRestaurant,
  RestaurantListQuery,
  UpdateRestaurant,
} from './restaurants.schemas.js';

@Injectable()
export class RestaurantsService {
  constructor(private readonly restaurants: RestaurantsRepository) {}

  list(query: RestaurantListQuery, admin = false) {
    return this.restaurants.list(query.limit, query.after, !admin);
  }

  async findBySlug(slug: string, admin = false) {
    const restaurant = await this.restaurants.findBySlug(slug, !admin);
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return restaurant;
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
