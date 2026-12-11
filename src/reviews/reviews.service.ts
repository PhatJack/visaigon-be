import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { ReviewsRepository } from './reviews.repository.js';
import type { PaginationQueryDto } from '../common/pagination/pagination.dto.js';
import type {
  AdminReviewsQuery,
  CreateReview,
  UpdateReview,
} from './reviews.schemas.js';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly reviews: ReviewsRepository,
    private readonly context: AuthenticationContext,
  ) {}

  listMine(query: PaginationQueryDto) {
    return this.listByUser(this.context.requireUser().id, query);
  }

  async listByUser(userId: string, query: PaginationQueryDto) {
    const { items, total } = await this.reviews.listByUser(userId, query);
    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async listAdmin(query: AdminReviewsQuery) {
    const { items, total } = await this.reviews.listAdmin(query);
    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async deleteAdmin(id: string) {
    if (!(await this.reviews.deleteAdmin(id)))
      throw new NotFoundException('Review not found');
  }

  async list(restaurantId: string, query: PaginationQueryDto) {
    if (!(await this.reviews.restaurantIsPublished(restaurantId))) {
      throw new NotFoundException('Restaurant not found');
    }
    const { items, total, averageRating } =
      await this.reviews.listForRestaurant(restaurantId, query);
    return {
      items,
      averageRating,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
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
