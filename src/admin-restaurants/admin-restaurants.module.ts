import { Module } from '@nestjs/common';
import { AdminPolicyModule } from '../auth/admin-policy.module.js';
import { AdminRestaurantsController } from './admin-restaurants.controller.js';
import { AdminRestaurantsRepository } from './admin-restaurants.repository.js';
import { AdminRestaurantsService } from './admin-restaurants.service.js';

@Module({ imports: [AdminPolicyModule], controllers: [AdminRestaurantsController], providers: [AdminRestaurantsRepository, AdminRestaurantsService] })
export class AdminRestaurantsModule {}
