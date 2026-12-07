import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import { AdminRestaurantsService } from './admin-restaurants.service.js';

@Controller('admin')
@Can(AdminPolicy, 'admin')
@ApiBearerAuth()
@ApiTags('Quản trị nhà hàng')
export class AdminRestaurantsController {
  constructor(private readonly admin: AdminRestaurantsService) {}
  @Get('wards') @ApiOperation({ summary: 'Danh sách phường xã' }) wards() {
    return this.admin.listWards();
  }
  @Get('restaurants/:restaurantId/images')
  @ApiOperation({ summary: 'Danh sách ảnh nhà hàng quản trị' })
  images(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) {
    return this.admin.images(restaurantId);
  }
  @Patch('restaurants/:restaurantId/images/:id/cover')
  @ApiOperation({ summary: 'Chọn ảnh bìa' })
  cover(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.admin.cover(restaurantId, id);
  }
  @Delete('restaurants/:restaurantId/images/:id')
  @ApiOperation({ summary: 'Xóa ảnh nhà hàng' })
  deleteImage(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.admin.deleteImage(restaurantId, id);
  }
}
