import { Module } from '@nestjs/common';
import { AdminPolicyModule } from '../auth/admin-policy.module.js';
import { TagsController } from './catalog.controller.js';
import { TagsRepository } from './catalog.repository.js';
import { TagsService } from './catalog.service.js';

@Module({
  imports: [AdminPolicyModule],
  controllers: [TagsController],
  providers: [TagsRepository, TagsService],
})
export class TagsModule {}
