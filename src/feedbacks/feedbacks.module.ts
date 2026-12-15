import { Module } from '@nestjs/common';
import { AdminPolicyModule } from '../auth/admin-policy.module.js';
import { FeedbacksController } from './feedbacks.controller.js';
import { FeedbacksRepository } from './feedbacks.repository.js';
import { FeedbacksService } from './feedbacks.service.js';

@Module({
  imports: [AdminPolicyModule],
  controllers: [FeedbacksController],
  providers: [FeedbacksRepository, FeedbacksService],
})
export class FeedbacksModule {}
