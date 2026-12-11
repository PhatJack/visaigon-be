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
  amenitySchema,
  tagSchema,
  catalogQuerySchema,
  type TagInput,
  type AmenityInput,
  type CatalogQuery,
} from './catalog.schemas.js';
import { TagsService } from './catalog.service.js';
@Controller()
@ApiTags('Tags và tiện ích')
export class TagsController {
  constructor(private readonly service: TagsService) {}
  @Public()
  @Get('tags/random')
  @ApiOperation({ summary: 'Tối đa 6 tag ngẫu nhiên, kể cả tag chưa có quán ăn' })
  listRandomTags() {
    return this.service.listRandomTags();
  }
  @Get('admin/tags')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Danh sách tag' })
  listTags(@Query({ schema: catalogQuerySchema }) q: CatalogQuery) {
    return this.service.listTags(q);
  }
  @Post('admin/tags') @Can(AdminPolicy, 'admin') @ApiBearerAuth() createTag(
    @Body({ schema: tagSchema }) b: TagInput,
  ) {
    return this.service.createTag(b);
  }
  @Patch('admin/tags/:id')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  updateTag(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: tagSchema }) b: TagInput,
  ) {
    return this.service.updateTag(id, b);
  }
  @Delete('admin/tags/:id')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  deleteTag(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteTag(id);
  }
  @Get('admin/amenities')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  listAmenities(@Query({ schema: catalogQuerySchema }) q: CatalogQuery) {
    return this.service.listAmenities(q);
  }
  @Post('admin/amenities')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  createAmenity(@Body({ schema: amenitySchema }) b: AmenityInput) {
    return this.service.createAmenity(b);
  }
  @Patch('admin/amenities/:id')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  updateAmenity(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: amenitySchema }) b: AmenityInput,
  ) {
    return this.service.updateAmenity(id, b);
  }
  @Delete('admin/amenities/:id')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  deleteAmenity(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteAmenity(id);
  }
  @Public() @Get('restaurants/:id/tags') tags(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.tags(id, true);
  }
  @Public() @Get('restaurants/:id/amenities') amenities(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.amenities(id, true);
  }
  @Get('admin/restaurants/:id/tags')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  adminTags(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.tags(id, false);
  }
  @Get('admin/restaurants/:id/amenities')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  adminAmenities(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.amenities(id, false);
  }
  @Post('admin/restaurants/:id/tags/:tagId')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  attachTag(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
  ) {
    return this.service.attachTag(id, tagId);
  }
  @Delete('admin/restaurants/:id/tags/:tagId')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  detachTag(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
  ) {
    return this.service.detachTag(id, tagId);
  }
  @Post('admin/restaurants/:id/amenities/:amenityId')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  attachAmenity(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('amenityId', ParseUUIDPipe) amenityId: string,
  ) {
    return this.service.attachAmenity(id, amenityId);
  }
  @Delete('admin/restaurants/:id/amenities/:amenityId')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  detachAmenity(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('amenityId', ParseUUIDPipe) amenityId: string,
  ) {
    return this.service.detachAmenity(id, amenityId);
  }
}
