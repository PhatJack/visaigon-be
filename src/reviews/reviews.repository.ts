import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { restaurants, reviews, users } from '../db/schema.js';

@Injectable()
export class ReviewsRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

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

  listForRestaurant(restaurantId: string) {
    return this.db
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
      .where(
        and(
          eq(reviews.restaurantId, restaurantId),
          eq(restaurants.isPublished, true),
        ),
      )
      .orderBy(desc(reviews.createdAt));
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
