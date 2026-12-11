import { Module } from '@nestjs/common';
import {
  FavouritesController,
  PublicFavouritesController,
} from './favourites.controller.js';
import { FavouritesRepository } from './favourites.repository.js';
import { FavouritesService } from './favourites.service.js';

@Module({
  controllers: [FavouritesController, PublicFavouritesController],
  providers: [FavouritesRepository, FavouritesService],
})
export class FavouritesModule {}
