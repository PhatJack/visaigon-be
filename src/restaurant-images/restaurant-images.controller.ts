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
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  InjectDisk,
  serveFile,
  StorageDisk,
  uploadToDisk,
  type StoredUpload,
} from '@nestjs/storage';
import type { Request, Response } from 'express';
import { ImageUploadGuard } from './image-upload.guard.js';
import { RestaurantImagesService } from './restaurant-images.service.js';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Controller('restaurants')
export class RestaurantImagesController {
  constructor(private readonly images: RestaurantImagesService) {}

  @Post(':restaurantId/images')
  @UseGuards(ImageUploadGuard)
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

@Controller('photos')
export class LocalPhotosController {
  constructor(@InjectDisk('photos') private readonly photos: StorageDisk) {}

  @Get(':key')
  serve(
    @Param('key') key: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return serveFile(this.photos, key, { req, res, disposition: 'inline' });
  }
}
