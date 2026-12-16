import { Module } from '@nestjs/common';
import {
  LocalPhotosController,
  RestaurantImagesController,
} from './restaurant-images.controller.js';
import { RestaurantImagesService } from './restaurant-images.service.js';
import { RestaurantImagesRepository } from './restaurant-images.repository.js';
import { AdminPolicyModule } from '../auth/admin-policy.module.js';
import { ImageUploadService } from './image-upload.service.js';

@Module({
  controllers: [RestaurantImagesController, LocalPhotosController],
  imports: [AdminPolicyModule],
  providers: [
    RestaurantImagesService,
    RestaurantImagesRepository,
    ImageUploadService,
  ],
})
export class RestaurantImagesModule {}
