import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectDisk, StorageDisk } from '@nestjs/storage';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import {
  ImageUploadService,
  type ImageUpload,
} from '../restaurant-images/image-upload.service.js';

@Controller('admin/categories')
@ApiTags('Danh mục quán')
export class CategoryImagesController {
  constructor(
    private readonly uploads: ImageUploadService,
    @InjectDisk('photos') private readonly photos: StorageDisk,
  ) {}

  @Post('image')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: { image: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOperation({ summary: 'Tải ảnh JPEG, PNG hoặc WebP cho danh mục' })
  @UseInterceptors(
    FileInterceptor('image', { defParamCharset: 'utf8', limits: { files: 1 } }),
  )
  async upload(@UploadedFile() file: ImageUpload | undefined) {
    const stored = await this.uploads.store(file, 'categories');
    return { imageUrl: this.photos.url(stored.key) };
  }
}
