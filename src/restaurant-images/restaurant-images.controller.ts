import {
  BadRequestException,
  Controller,
  Get,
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
import {
  InjectDisk,
  serveFile,
  StorageDisk,
  uploadToDisk,
  type StoredUpload,
} from '@nestjs/storage';
import type { Request, Response } from 'express';
import { AdminPolicy } from '../auth/admin.policy.js';
import { RestaurantImagesService } from './restaurant-images.service.js';
import { SkipResponseEnvelope } from '../common/response/response-envelope.interceptor.js';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Controller('restaurants')
@ApiTags('Ảnh nhà hàng')
export class RestaurantImagesController {
  constructor(
    private readonly images: RestaurantImagesService,
    @InjectDisk('photos') private readonly photos: StorageDisk,
  ) {}

  @Post('menu-image')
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
  @ApiOperation({ summary: 'Tải ảnh thực đơn lên trước khi lưu nhà hàng' })
  @UseInterceptors(
    FileInterceptor('image', {
      storage: uploadToDisk({
        disk: 'photos',
        contentTypes: IMAGE_TYPES,
        cacheControl: 'public, max-age=31536000, immutable',
      }),
      limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
    }),
  )
  uploadMenu(@UploadedFile() file: StoredUpload | undefined) {
    if (!file) {
      throw new BadRequestException('Attach an image using the "image" field');
    }

    return { imageUrl: this.photos.url(file.key) };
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
      'Dành cho admin; tải một ảnh JPEG, PNG hoặc WebP tối đa 5 MB lên R2 và lưu metadata ảnh cho nhà hàng.',
  })
  @UseInterceptors(
    FileInterceptor('image', {
      storage: uploadToDisk({
        disk: 'photos',
        contentTypes: IMAGE_TYPES,
        cacheControl: 'public, max-age=31536000, immutable',
      }),
      limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
    }),
  )
  upload(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @UploadedFile() file: StoredUpload | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('Attach an image using the "image" field');
    }

    return this.images.add(restaurantId, file);
  }
}

@Public()
@Controller('photos')
@ApiTags('Ảnh nhà hàng')
@SkipResponseEnvelope()
export class LocalPhotosController {
  constructor(@InjectDisk('photos') private readonly photos: StorageDisk) {}

  @Get(':key')
  @ApiOperation({
    summary: 'Xem ảnh theo khóa lưu trữ',
    description: 'Trả về nội dung ảnh công khai từ kho lưu trữ bằng khóa ảnh.',
  })
  serve(
    @Param('key') key: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return serveFile(this.photos, key, { req, res, disposition: 'inline' });
  }
}
