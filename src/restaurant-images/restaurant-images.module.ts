import { Module } from '@nestjs/common';
import {
  LocalPhotosController,
  RestaurantImagesController,
} from './restaurant-images.controller.js';
import { ImageUploadGuard } from './image-upload.guard.js';
import { RestaurantImagesService } from './restaurant-images.service.js';

@Module({
  controllers: [RestaurantImagesController, LocalPhotosController],
  providers: [ImageUploadGuard, RestaurantImagesService],
})
export class RestaurantImagesModule {}
