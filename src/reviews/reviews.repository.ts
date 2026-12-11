import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { restaurants, reviews, users } from '../db/schema.js';
import type { AdminReviewsQuery } from './reviews.schemas.js';
import type { PaginationQueryDto } from '../common/pagination/pagination.dto.js';

@Injectable()
export class ReviewsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async listByUser(userId: string, { page, limit }: PaginationQueryDto) {
    const where = and(
      eq(reviews.userId, userId),
      eq(restaurants.isPublished, true),
    );
    const [items, [result]] = await Promise.all([
      this.db
        .select({
          id: reviews.id,
          restaurantId: reviews.restaurantId,
          restaurantName: restaurants.name,
          restaurantSlug: restaurants.slug,
          rating: reviews.rating,
          reviewerType: reviews.reviewerType,
          content: reviews.content,
          createdAt: reviews.createdAt,
          updatedAt: reviews.updatedAt,
        })
        .from(reviews)
        .innerJoin(restaurants, eq(reviews.restaurantId, restaurants.id))
        .where(where)
        .orderBy(desc(reviews.createdAt), desc(reviews.id))
        .limit(limit)
        .offset((page - 1) * limit),
      this.db
        .select({ total: count() })
        .from(reviews)
        .innerJoin(restaurants, eq(reviews.restaurantId, restaurants.id))
        .where(where),
    ]);
    return { items, total: result?.total ?? 0 };
  }

  async listAdmin({ page, limit, search, rating }: AdminReviewsQuery) {
    const term = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    const where = and(
      search
        ? or(
            ilike(reviews.content, term),
            ilike(users.displayName, term),
            ilike(restaurants.name, term),
          )
        : undefined,
      rating === 'all' ? undefined : eq(reviews.rating, Number(rating)),
    );
    const [items, [result]] = await Promise.all([
      this.db
        .select({
          id: reviews.id,
          userId: reviews.userId,
          restaurantId: reviews.restaurantId,
          displayName: users.displayName,
          restaurantName: restaurants.name,
          rating: reviews.rating,
          content: reviews.content,
          createdAt: reviews.createdAt,
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .innerJoin(restaurants, eq(reviews.restaurantId, restaurants.id))
        .where(where)
        .orderBy(desc(reviews.createdAt), asc(reviews.id))
        .limit(limit)
        .offset((page - 1) * limit),
      this.db
        .select({ total: count() })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .innerJoin(restaurants, eq(reviews.restaurantId, restaurants.id))
        .where(where),
    ]);
    return { items, total: result?.total ?? 0 };
  }

  async deleteAdmin(id: string) {
    const [review] = await this.db
      .delete(reviews)
      .where(eq(reviews.id, id))
      .returning({ id: reviews.id });
    return review ?? null;
  }

  async restaurantIsPublished(restaurantId: string) {
    const [restaurant] = await this.db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(
        and(
          eq(restaurants.id, restaurantId),
          eq(restaurants.isPublished, true),
        ),
      )
      .limit(1);
    return !!restaurant;
  }

  async listForRestaurant(
    restaurantId: string,
    { page, limit }: PaginationQueryDto,
  ) {
    const where = and(
      eq(reviews.restaurantId, restaurantId),
      eq(restaurants.isPublished, true),
    );
    const [items, [summary]] = await Promise.all([
      this.db
        .select({
          id: reviews.id,
          restaurantId: reviews.restaurantId,
          userId: reviews.userId,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
          rating: reviews.rating,
          reviewerType: reviews.reviewerType,
          content: reviews.content,
          createdAt: reviews.createdAt,
          updatedAt: reviews.updatedAt,
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .innerJoin(restaurants, eq(reviews.restaurantId, restaurants.id))
        .where(where)
        .orderBy(desc(reviews.createdAt), desc(reviews.id))
        .limit(limit)
        .offset((page - 1) * limit),
      this.db
        .select({
          total: count(),
          averageRating: sql<
            string | null
          >`round(avg(${reviews.rating}), 1)::text`,
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .innerJoin(restaurants, eq(reviews.restaurantId, restaurants.id))
        .where(where),
    ]);
    return {
      items,
      total: summary?.total ?? 0,
      averageRating: summary?.averageRating ?? null,
    };
  }

  async create(values: typeof reviews.$inferInsert) {
    const [review] = await this.db.insert(reviews).values(values).returning();
    return review;
  }

  async updateOwned(
    id: string,
    userId: string,
    changes: Partial<typeof reviews.$inferInsert>,
  ) {
    const [review] = await this.db
      .update(reviews)
      .set({ ...changes, updatedAt: new Date() })
      .where(and(eq(reviews.id, id), eq(reviews.userId, userId)))
      .returning();
    return review ?? null;
  }

  async deleteOwned(id: string, userId: string) {
    const [review] = await this.db
      .delete(reviews)
      .where(and(eq(reviews.id, id), eq(reviews.userId, userId)))
      .returning({ id: reviews.id });
    return review ?? null;
  }
}
