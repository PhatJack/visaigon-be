import type { Restaurant } from '../db/schema.js';

export type RestaurantWithCoverImage = Restaurant & {
  coverImageUrl: string | null;
};
