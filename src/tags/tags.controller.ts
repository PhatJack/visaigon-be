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
import { AdminPolicy } from '../auth/admin.policy.js';
import {
  createTagSchema,
  updateTagSchema,
  type CreateTag,
} from './tags.schemas.js';
import { TagsService } from './tags.service.js';

@Controller()
@ApiTags('Thẻ nhà hàng')
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get('restaurants/admin/:restaurantId/tags')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Lấy thẻ nhà hàng (quản trị)',
    description:
      'Dành cho admin; trả về các thẻ gắn với nhà hàng, bao gồm dữ liệu quản trị.',
  })
  listAdmin(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) {
    return this.tags.listAdmin(restaurantId);
  }

  @Public()
  @Get('restaurants/:restaurantId/tags')
  @ApiOperation({
    summary: 'Lấy thẻ công khai của nhà hàng',
    description: 'Trả về danh sách thẻ công khai của nhà hàng theo UUID.',
  })
  list(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) {
    return this.tags.list(restaurantId);
  }

  @Post('restaurants/:restaurantId/tags')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tạo thẻ cho nhà hàng',
    description: 'Dành cho admin; tạo và gắn thẻ mới vào nhà hàng.',
  })
  create(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Body({ schema: createTagSchema }) body: CreateTag,
  ) {
    return this.tags.create(restaurantId, body.name);
  }

  @Patch('restaurant-tags/:id')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Đổi tên thẻ',
    description:
      'Dành cho admin; cập nhật tên thẻ theo UUID liên kết nhà hàng.',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateTagSchema }) body: CreateTag,
  ) {
    return this.tags.update(id, body.name);
  }

  @Delete('restaurant-tags/:id')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Xóa thẻ khỏi nhà hàng',
    description: 'Dành cho admin; xóa thẻ liên kết theo UUID.',
  })
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.tags.delete(id);
  }
}
