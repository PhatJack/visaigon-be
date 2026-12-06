import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AdminPolicy } from '../auth/admin.policy.js';
import { AdminRestaurantsService } from './admin-restaurants.service.js';

const amenitySchema = z.strictObject({ icon: z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), label: z.string().trim().min(1).max(200) });
type AmenityInput = z.infer<typeof amenitySchema>;

@Controller('admin')
@Can(AdminPolicy, 'admin')
@ApiBearerAuth()
@ApiTags('Quản trị nhà hàng')
export class AdminRestaurantsController {
  constructor(private readonly admin: AdminRestaurantsService) {}
  @Get('wards') @ApiOperation({ summary: 'Danh sách phường xã' }) wards() { return this.admin.listWards(); }
  @Get('tag-names') @ApiOperation({ summary: 'Danh sách tên tag hiện có' }) tags() { return this.admin.tagNames(); }
  @Get('restaurants/:restaurantId/images') @ApiOperation({ summary: 'Danh sách ảnh nhà hàng quản trị' }) images(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) { return this.admin.images(restaurantId); }
  @Patch('restaurants/:restaurantId/images/:id/cover') @ApiOperation({ summary: 'Chọn ảnh bìa' }) cover(@Param('restaurantId', ParseUUIDPipe) restaurantId: string, @Param('id', ParseUUIDPipe) id: string) { return this.admin.cover(restaurantId, id); }
  @Delete('restaurants/:restaurantId/images/:id') @ApiOperation({ summary: 'Xóa ảnh nhà hàng' }) deleteImage(@Param('restaurantId', ParseUUIDPipe) restaurantId: string, @Param('id', ParseUUIDPipe) id: string) { return this.admin.deleteImage(restaurantId, id); }
  @Get('restaurants/:restaurantId/amenities') @ApiOperation({ summary: 'Danh sách tiện ích' }) amenities(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) { return this.admin.listAmenities(restaurantId); }
  @Post('restaurants/:restaurantId/amenities') @ApiOperation({ summary: 'Thêm tiện ích' }) create(@Param('restaurantId', ParseUUIDPipe) restaurantId: string, @Body({ schema: amenitySchema }) body: AmenityInput) { return this.admin.createAmenity(restaurantId, body); }
  @Patch('restaurants/:restaurantId/amenities/:id') @ApiOperation({ summary: 'Sửa tiện ích' }) update(@Param('restaurantId', ParseUUIDPipe) restaurantId: string, @Param('id', ParseUUIDPipe) id: string, @Body({ schema: amenitySchema }) body: AmenityInput) { return this.admin.updateAmenity(restaurantId, id, body); }
  @Delete('restaurants/:restaurantId/amenities/:id') @ApiOperation({ summary: 'Xóa tiện ích' }) delete(@Param('restaurantId', ParseUUIDPipe) restaurantId: string, @Param('id', ParseUUIDPipe) id: string) { return this.admin.deleteAmenity(restaurantId, id); }
}
