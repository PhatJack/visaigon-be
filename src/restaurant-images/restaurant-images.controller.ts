import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Can } from '@nestjs/authorization';
import { Public } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { InjectDisk, serveFile, StorageDisk } from '@nestjs/storage';
import type { Request, Response } from 'express';
import { AdminPolicy } from '../auth/admin.policy.js';
import { RestaurantImagesService } from './restaurant-images.service.js';
import {
  ImageUploadService,
  type ImageUpload,
} from './image-upload.service.js';
import { SkipResponseEnvelope } from '../common/response/response-envelope.interceptor.js';
import { createRestaurantSchema } from '../restaurants/restaurants.schemas.js';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

@Controller('restaurants')
@ApiTags('Ảnh nhà hàng')
export class RestaurantImagesController {
  constructor(
    private readonly images: RestaurantImagesService,
    @InjectDisk('photos') private readonly photos: StorageDisk,
    private readonly uploads: ImageUploadService,
  ) {}

  @Post(':restaurantId/menu-image')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: {
        image: {
          type: 'string',
          format: 'binary',
          description: 'Ảnh JPEG, PNG hoặc WebP, tối đa 5 MB.',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Tải ảnh thực đơn của nhà hàng' })
  @UseInterceptors(
    FileInterceptor('image', {
      defParamCharset: 'utf8',
      limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
    }),
  )
  async uploadMenu(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @UploadedFile() file: ImageUpload | undefined,
  ) {
    const folder = await this.images.uploadFolder(restaurantId);
    const stored = await this.uploads.store(file, folder, 'filename');
    return { imageUrl: this.photos.url(stored.key) };
  }

  @Public()
  @Get(':restaurantId/images')
  @ApiOperation({
    summary: 'Lấy danh sách ảnh nhà hàng',
    description: 'Trả về ảnh của nhà hàng đã xuất bản, ưu tiên ảnh bìa.',
  })
  list(@Param('restaurantId', ParseUUIDPipe) restaurantId: string) {
    return this.images.list(restaurantId);
  }

  @Post(':restaurantId/images')
  @Can(AdminPolicy, 'admin')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: {
        image: {
          type: 'string',
          format: 'binary',
          description: 'Ảnh JPEG, PNG hoặc WebP, tối đa 5 MB.',
        },
      },
    },
  })
  @ApiOperation({
    summary: 'Tải ảnh nhà hàng lên',
    description:
      'Dành cho admin; nhận ảnh JPEG, PNG hoặc WebP tối đa 5 MB, giữ nguyên định dạng khi lưu lên R2.',
  })
  @UseInterceptors(
    FileInterceptor('image', {
      defParamCharset: 'utf8',
      limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
    }),
  )
  async upload(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @UploadedFile() file: ImageUpload | undefined,
  ) {
    const folder = await this.images.uploadFolder(restaurantId);
    const stored = await this.uploads.store(file, folder, 'filename');
    return this.images.add(restaurantId, stored);
  }
}

@Public()
@Controller('photos')
@ApiTags('Ảnh nhà hàng')
@SkipResponseEnvelope()
export class LocalPhotosController {
  constructor(@InjectDisk('photos') private readonly photos: StorageDisk) {}

  @Get('restaurants/:slug/:key')
  serveRestaurant(
    @Param('slug') slug: string,
    @Param('key') key: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (
      !createRestaurantSchema.shape.slug.safeParse(slug).success ||
      !/^[a-f0-9-]{36}[.-][^/\\]+$/u.test(key)
    ) {
      throw new NotFoundException();
    }
    return serveFile(this.photos, `restaurants/${slug}/${key}`, {
      req,
      res,
      disposition: 'inline',
    });
  }

  @Get(['categories/:key', 'categories/:uploadId/:key'])
  serveCategory(
    @Param('key') key: string,
    @Param('uploadId', new ParseUUIDPipe({ optional: true, version: '4' }))
    uploadId: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const path = ['categories', uploadId, key].filter(Boolean).join('/');
    return serveFile(this.photos, path, { req, res, disposition: 'inline' });
  }

  @Get([':key', ':uploadId/:key'])
  @ApiOperation({
    summary: 'Xem ảnh theo khóa lưu trữ',
    description: 'Trả về nội dung ảnh công khai từ kho lưu trữ bằng khóa ảnh.',
  })
  serve(
    @Param('key') key: string,
    @Param('uploadId', new ParseUUIDPipe({ optional: true, version: '4' }))
    uploadId: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const path = uploadId ? `${uploadId}/${key}` : key;
    return serveFile(this.photos, path, { req, res, disposition: 'inline' });
  }
}
