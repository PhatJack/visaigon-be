import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { feedbacks, users } from '../db/schema.js';
import type {
  AdminFeedbacksQuery,
  FeedbackStatus,
} from './feedbacks.schemas.js';

const selection = {
  id: feedbacks.id,
  userId: feedbacks.userId,
  content: feedbacks.content,
  contact: feedbacks.contact,
  pageUrl: feedbacks.pageUrl,
  status: feedbacks.status,
  createdAt: feedbacks.createdAt,
  updatedAt: feedbacks.updatedAt,
  displayName: users.displayName,
};

@Injectable()
export class FeedbacksRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async create(values: typeof feedbacks.$inferInsert) {
    const [result] = await this.db
      .insert(feedbacks)
      .values(values)
      .returning({ id: feedbacks.id, createdAt: feedbacks.createdAt });
    return result;
  }

  async list({ page, limit, status, search }: AdminFeedbacksQuery) {
    const term = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    const where = and(
      status === 'all' ? undefined : eq(feedbacks.status, status),
      search
        ? or(ilike(feedbacks.content, term), ilike(feedbacks.contact, term))
        : undefined,
    );
    const [items, [result]] = await Promise.all([
      this.db
        .select(selection)
        .from(feedbacks)
        .leftJoin(users, eq(feedbacks.userId, users.id))
        .where(where)
        .orderBy(desc(feedbacks.createdAt), desc(feedbacks.id))
        .limit(limit)
        .offset((page - 1) * limit),
      this.db.select({ total: count() }).from(feedbacks).where(where),
    ]);
    return { items, total: result?.total ?? 0 };
  }

  async findById(id: string) {
    const [result] = await this.db
      .select(selection)
      .from(feedbacks)
      .leftJoin(users, eq(feedbacks.userId, users.id))
      .where(eq(feedbacks.id, id))
      .limit(1);
    return result ?? null;
  }

  async updateStatus(id: string, status: FeedbackStatus) {
    const [result] = await this.db
      .update(feedbacks)
      .set({ status, updatedAt: new Date() })
      .where(eq(feedbacks.id, id))
      .returning({
        id: feedbacks.id,
        status: feedbacks.status,
        updatedAt: feedbacks.updatedAt,
      });
    return result ?? null;
  }
}
