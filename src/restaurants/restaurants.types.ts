import type { Restaurant } from '../db/schema.js';

export type RestaurantSitemapItem = {
  slug: string;
  updatedAt: string;
};

export type RestaurantWithCoverImage = Restaurant & {
  coverImageUrl: string | null;
};
