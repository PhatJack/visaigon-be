import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Public } from '@nestjs/authentication';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createReviewSchema,
  updateReviewSchema,
  type CreateReview,
  type UpdateReview,
} from './reviews.schemas.js';
import { ReviewsService } from './reviews.service.js';

@Controller()
@ApiTags('Đánh giá')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Public()
  @Get('restaurants/:restaurantId/reviews')
  @ApiOperation({
    summary: 'Lấy đánh giá của nhà hàng',
    description: 'Trả về danh sách đánh giá công khai theo UUID nhà hàng.',
  })
  list(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) {
    return this.reviews.list(restaurantId);
  }

  @Post('restaurants/:restaurantId/reviews')
  @Can.Anyone()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tạo đánh giá',
    description:
      'Người dùng đã đăng nhập tạo đánh giá cho nhà hàng; userId được lấy từ token.',
  })
  create(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Body({ schema: createReviewSchema }) body: CreateReview,
  ) {
    return this.reviews.create(restaurantId, body);
  }

  @Patch('reviews/:id')
  @Can.Anyone()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cập nhật đánh giá',
    description: 'Cập nhật đánh giá của chính người dùng đang đăng nhập.',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateReviewSchema }) body: UpdateReview,
  ) {
    return this.reviews.update(id, body);
  }

  @Delete('reviews/:id')
  @Can.Anyone()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Xóa đánh giá',
    description: 'Xóa đánh giá thuộc về người dùng đang đăng nhập.',
  })
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.delete(id);
  }
}
