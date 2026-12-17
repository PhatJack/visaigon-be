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
  createRestaurantSchema,
  restaurantAdminListSchema,
  restaurantAdminPageSchema,
  restaurantListSchema,
  updateRestaurantSchema,
  type CreateRestaurant,
  type RestaurantAdminListQuery,
  type RestaurantAdminPageQuery,
  type RestaurantListQuery,
  type UpdateRestaurant,
} from './restaurants.schemas.js';
import { RestaurantsService } from './restaurants.service.js';

@Controller('restaurants')
@ApiTags('Nhà hàng')
export class RestaurantsController {
  constructor(private readonly restaurants: RestaurantsService) {}

  @Get('admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Lấy danh sách nhà hàng quản trị',
    description:
      'Dành cho admin; trả về danh sách nhà hàng bao gồm cả những nhà hàng chưa xuất bản và hỗ trợ các bộ lọc, phân trang.',
  })
  @Can(AdminPolicy, 'admin')
  listAdmin(
    @Query({ schema: restaurantAdminListSchema })
    query: RestaurantAdminListQuery,
  ) {
    return this.restaurants.list(query, true);
  }

  @Get('admin/list')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tìm kiếm danh sách nhà hàng quản trị' })
  listAdminPage(
    @Query({ schema: restaurantAdminPageSchema })
    query: RestaurantAdminPageQuery,
  ) {
    return this.restaurants.listAdminPage(query);
  }

  @Get('admin/:id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Lấy nhà hàng theo ID (quản trị)',
    description:
      'Dành cho admin; tra cứu nhà hàng theo UUID, kể cả nhà hàng chưa xuất bản.',
  })
  @Can(AdminPolicy, 'admin')
  findAdminById(@Param('id', ParseUUIDPipe) id: string) {
    return this.restaurants.findAdminById(id);
  }

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Lấy danh sách nhà hàng công khai',
    description:
      'Trả về các nhà hàng đã xuất bản cùng URL ảnh bìa coverImageUrl; ảnh bìa được chọn từ ảnh đánh dấu isCover hoặc ảnh đầu tiên theo thứ tự. Hỗ trợ page (mặc định 1) và limit (mặc định 10, tối đa 100); response gồm items và meta.',
  })
  list(@Query({ schema: restaurantListSchema }) query: RestaurantListQuery) {
    return this.restaurants.listPaginated(query);
  }

  @Public()
  @Get('sitemap')
  @ApiOperation({
    summary: 'Dữ liệu sitemap nhà hàng',
    description:
      'Chỉ trả slug và updatedAt của toàn bộ nhà hàng đã xuất bản (isPublished = true).',
  })
  listSitemap() {
    return this.restaurants.listSitemap();
  }

  @Public()
  @Get('search-options')
  @ApiOperation({ summary: 'Danh mục bộ lọc tìm nhà hàng' })
  searchOptions() {
    return this.restaurants.searchOptions();
  }

  @Public()
  @Get(':slug/extras')
  @ApiOperation({ summary: 'Tags, tiện ích và danh mục của quán đã xuất bản trong một request' })
  findExtrasBySlug(@Param('slug') slug: string) {
    return this.restaurants.findExtrasBySlug(slug);
  }

  @Public()
  @Get('wards/random')
  @ApiOperation({
    summary: 'Lấy ngẫu nhiên các phường có nhà hàng đã xuất bản',
    description:
      'Trả về tối đa 7 phường ngẫu nhiên có ít nhất một nhà hàng đã xuất bản, kèm số lượng nhà hàng.',
  })
  randomWardsWithRestaurants() {
    return this.restaurants.listRandomWardsWithRestaurants();
  }

  @Public()
  @Get(':slug')
  @ApiOperation({
    summary: 'Lấy chi tiết nhà hàng',
    description:
      'Trả về nhà hàng đã xuất bản, ảnh bìa, openingTime/closingTime và danh sách menuItems.',
  })
  findBySlug(@Param('slug') slug: string) {
    return this.restaurants.findBySlug(slug);
  }

  @Post()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tạo nhà hàng',
    description:
      'Dành cho admin; tạo nhà hàng với giờ mở/đóng theo cặp và menuItems (name, description, price) tùy chọn, cùng tagIds và amenityIds.',
  })
  @Can(AdminPolicy, 'admin')
  create(@Body({ schema: createRestaurantSchema }) body: CreateRestaurant) {
    return this.restaurants.create(body);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cập nhật nhà hàng',
    description:
      'Dành cho admin; cập nhật nhà hàng. Giờ mở/đóng gửi theo cặp, hoặc cả hai null để xóa. Bỏ menuItems để giữ món cũ; gửi [] để xóa hết; gửi danh sách để thay thế trong cùng transaction.',
  })
  @Can(AdminPolicy, 'admin')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateRestaurantSchema }) body: UpdateRestaurant,
  ) {
    return this.restaurants.update(id, body);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Xóa nhà hàng',
    description: 'Dành cho admin; xóa nhà hàng theo UUID.',
  })
  @Can(AdminPolicy, 'admin')
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.restaurants.delete(id);
  }
}
