import { Module } from '@nestjs/common';
import { AdminPolicyModule } from '../auth/admin-policy.module.js';
import { CategoriesController } from './categories.controller.js';
import { CategoriesRepository } from './categories.repository.js';
import { CategoriesService } from './categories.service.js';
import { CategoryImagesController } from './category-images.controller.js';
import { ImageUploadService } from '../restaurant-images/image-upload.service.js';

@Module({
  imports: [AdminPolicyModule],
  controllers: [CategoriesController, CategoryImagesController],
  providers: [CategoriesRepository, CategoriesService, ImageUploadService],
})
export class CategoriesModule {}
