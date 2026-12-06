import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { ReviewsRepository } from './reviews.repository.js';
import type { CreateReview, UpdateReview } from './reviews.schemas.js';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly reviews: ReviewsRepository,
    private readonly context: AuthenticationContext,
  ) {}

  list(restaurantId: string) {
    return this.reviews.listForRestaurant(restaurantId);
  }

  async create(restaurantId: string, input: CreateReview) {
    if (!(await this.reviews.restaurantIsPublished(restaurantId))) {
      throw new NotFoundException('Restaurant not found');
    }
    return this.reviews.create({
      ...input,
      restaurantId,
      userId: this.context.requireUser().id,
    });
  }

  async update(id: string, input: UpdateReview) {
    const review = await this.reviews.updateOwned(
      id,
      this.context.requireUser().id,
      input,
    );
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }

  async delete(id: string) {
    if (!(await this.reviews.deleteOwned(id, this.context.requireUser().id))) {
      throw new NotFoundException('Review not found');
    }
  }
}
