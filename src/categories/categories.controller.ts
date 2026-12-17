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
  categorySchema,
  categoryQuerySchema,
  type CategoryInput,
  type CategoryQuery,
} from './categories.schemas.js';
import { CategoriesService } from './categories.service.js';

@Controller()
@ApiTags('Danh mục quán')
export class CategoriesController {
  constructor(private readonly service: CategoriesService) {}

  @Public()
  @Get('categories/dishes')
  @ApiOperation({ summary: 'Tất cả danh mục món ăn (DISH), không phân trang' })
  listDishCategories() {
    return this.service.listDishCategories();
  }
  @Get('admin/categories')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Danh sách danh mục' })
  listCategories(@Query({ schema: categoryQuerySchema }) q: CategoryQuery) {
    return this.service.listCategories(q);
  }
  @Post('admin/categories')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  createCategory(@Body({ schema: categorySchema }) b: CategoryInput) {
    return this.service.createCategory(b);
  }
  @Patch('admin/categories/:id')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: categorySchema }) b: CategoryInput,
  ) {
    return this.service.updateCategory(id, b);
  }
  @Delete('admin/categories/:id')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  deleteCategory(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteCategory(id);
  }
  @Public() @Get('restaurants/:id/categories') categories(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.categories(id, true);
  }
  @Get('admin/restaurants/:id/categories')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  adminCategories(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.categories(id, false);
  }
  @Post('admin/restaurants/:id/categories/:categoryId')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  attachCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
  ) {
    return this.service.attachCategory(id, categoryId);
  }
  @Delete('admin/restaurants/:id/categories/:categoryId')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  detachCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
  ) {
    return this.service.detachCategory(id, categoryId);
  }
}
