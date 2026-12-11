import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Public } from '@nestjs/authentication';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import {
  createReviewSchema,
  restaurantReviewsQuerySchema,
  adminReviewsQuerySchema,
  type AdminReviewsQuery,
  updateReviewSchema,
  type CreateReview,
  type UpdateReview,
} from './reviews.schemas.js';
import { ReviewsService } from './reviews.service.js';
import {
  paginationQuerySchema,
  type PaginationQueryDto,
} from '../common/pagination/pagination.dto.js';

@Controller()
@ApiTags('Đánh giá')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('users/me/reviews')
  @Can.Anyone()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Danh sách đánh giá của tôi' })
  listMine(
    @Query({ schema: paginationQuerySchema }) query: PaginationQueryDto,
  ) {
    return this.reviews.listMine(query);
  }

  @Public()
  @Get('users/profiles/:userId/reviews')
  @ApiOperation({ summary: 'Đánh giá công khai của một người dùng' })
  listByUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query({ schema: paginationQuerySchema }) query: PaginationQueryDto,
  ) {
    return this.reviews.listByUser(userId, query);
  }

  @Get('reviews/admin/list')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tìm kiếm đánh giá cho quản trị viên' })
  listAdmin(
    @Query({ schema: adminReviewsQuerySchema }) query: AdminReviewsQuery,
  ) {
    return this.reviews.listAdmin(query);
  }

  @Delete('reviews/admin/:id')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Xóa đánh giá bởi quản trị viên' })
  deleteAdmin(@Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.deleteAdmin(id);
  }

  @Public()
  @Get('restaurants/:restaurantId/reviews')
  @ApiOperation({
    summary: 'Lấy đánh giá của nhà hàng',
    description:
      'Phân trang tối đa 3 đánh giá, kèm tổng số và điểm trung bình của toàn bộ đánh giá công khai.',
  })
  list(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Query({ schema: restaurantReviewsQuerySchema }) query: PaginationQueryDto,
  ) {
    return this.reviews.list(restaurantId, query);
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
