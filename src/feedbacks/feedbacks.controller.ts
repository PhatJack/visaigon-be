import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Authenticate } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import { FeedbacksService } from './feedbacks.service.js';
import {
  adminFeedbacksQuerySchema,
  createFeedbackSchema,
  updateFeedbackStatusSchema,
  type AdminFeedbacksQuery,
  type CreateFeedback,
  type FeedbackStatus,
} from './feedbacks.schemas.js';

@Controller()
@ApiTags('Góp ý')
export class FeedbacksController {
  constructor(private readonly feedbacks: FeedbacksService) {}

  @Post('feedbacks')
  @Authenticate({ optional: true })
  @Can.Anyone()
  @Throttle({
    default: {
      limit: 5,
      ttl: 600_000,
      blockDuration: 600_000,
      getTracker: (req) => `ip:${req.ip}`,
    },
  })
  @ApiOperation({ summary: 'Gửi góp ý' })
  create(@Body({ schema: createFeedbackSchema }) body: CreateFeedback) {
    return this.feedbacks.create(body);
  }

  @Get('admin/feedbacks')
  @Can(AdminPolicy, 'admin')
  @ApiOperation({ summary: 'Danh sách góp ý cho quản trị viên' })
  list(
    @Query({ schema: adminFeedbacksQuerySchema }) query: AdminFeedbacksQuery,
  ) {
    return this.feedbacks.list(query);
  }

  @Get('admin/feedbacks/:id')
  @Can(AdminPolicy, 'admin')
  @ApiOperation({ summary: 'Chi tiết góp ý' })
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.feedbacks.detail(id);
  }

  @Patch('admin/feedbacks/:id/status')
  @Can(AdminPolicy, 'admin')
  @ApiOperation({ summary: 'Cập nhật trạng thái góp ý' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateFeedbackStatusSchema })
    body: { status: FeedbackStatus },
  ) {
    return this.feedbacks.updateStatus(id, body.status);
  }
}
