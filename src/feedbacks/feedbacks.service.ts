import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { FeedbacksRepository } from './feedbacks.repository.js';
import type {
  AdminFeedbacksQuery,
  CreateFeedback,
  FeedbackStatus,
} from './feedbacks.schemas.js';

@Injectable()
export class FeedbacksService {
  constructor(
    private readonly feedbacks: FeedbacksRepository,
    private readonly context: AuthenticationContext,
  ) {}

  create(input: CreateFeedback) {
    return this.feedbacks.create({
      ...input,
      userId: this.context.user?.id ?? null,
    });
  }

  async list(query: AdminFeedbacksQuery) {
    const { items, total } = await this.feedbacks.list(query);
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

  async detail(id: string) {
    const result = await this.feedbacks.findById(id);
    if (!result) throw new NotFoundException('Không tìm thấy góp ý.');
    return result;
  }

  async updateStatus(id: string, status: FeedbackStatus) {
    const result = await this.feedbacks.updateStatus(id, status);
    if (!result) throw new NotFoundException('Không tìm thấy góp ý.');
    return result;
  }
}
