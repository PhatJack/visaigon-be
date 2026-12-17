import type { Restaurant, catalog, categories } from '../db/schema.js';

export type RestaurantExtras = {
  tags: Pick<typeof catalog.$inferSelect, 'id' | 'label' | 'icon'>[];
  amenities: Pick<typeof catalog.$inferSelect, 'id' | 'label' | 'icon'>[];
  categories: Pick<
    typeof categories.$inferSelect,
    'id' | 'type' | 'label' | 'slug' | 'image'
  >[];
};

export type RestaurantSitemapItem = {
  slug: string;
  updatedAt: string;
};

export type RestaurantWithCoverImage = Restaurant & {
  coverImageUrl: string | null;
};
