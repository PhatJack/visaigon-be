import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { FavouritesRepository } from './favourites.repository.js';

@Injectable()
export class FavouritesService {
  constructor(
    private readonly favourites: FavouritesRepository,
    private readonly context: AuthenticationContext,
  ) {}

  list() {
    return this.listByUser(this.context.requireUser().id);
  }

  listByUser(userId: string) {
    return this.favourites.list(userId);
  }

  async status(restaurantId: string) {
    const userId = this.context.requireUser().id;
    return {
      isFavourite: await this.favourites.exists(userId, restaurantId),
    };
  }

  async add(restaurantId: string) {
    if (!(await this.favourites.restaurantExists(restaurantId))) {
      throw new NotFoundException('Restaurant not found');
    }
    return this.favourites.add(this.context.requireUser().id, restaurantId);
  }

  async remove(restaurantId: string) {
    if (
      !(await this.favourites.remove(
        this.context.requireUser().id,
        restaurantId,
      ))
    ) {
      throw new NotFoundException('Favourite not found');
    }
  }
}
