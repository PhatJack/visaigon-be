import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  pgEnum,
  primaryKey,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

export const wards = pgTable('wards', {
  id: uuid().defaultRandom().primaryKey(),
  code: text().notNull().unique(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  fullName: text('full_name').notNull(),
  type: text().$type<'WARD' | 'COMMUNE' | 'SPECIAL_ZONE'>().notNull(),
  typeLabel: text('type_label').notNull(),
}).enableRLS();

export const restaurants = pgTable(
  'restaurants',
  {
    id: uuid().defaultRandom().primaryKey(),
    name: text().notNull(),
    slug: text().notNull().unique(),
    description: text(),
    address: text().notNull(),
    wardId: uuid('ward_id').references(() => wards.id, {
      onDelete: 'set null',
    }),
    minPrice: integer('min_price'),
    maxPrice: integer('max_price'),
    menu: text(),
    openingTime: time('opening_time', { precision: 0 }),
    closingTime: time('closing_time', { precision: 0 }),
    latitude: numeric({ precision: 10, scale: 7 }),
    longitude: numeric({ precision: 10, scale: 7 }),
    phone: text(),
    website: text(),
    hasMichelinStar: boolean('has_michelin_star').notNull().default(false),
    isPublished: boolean('is_published').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'restaurants_opening_hours_pair_check',
      sql`(${table.openingTime} is null) = (${table.closingTime} is null)`,
    ),
  ],
).enableRLS();

export const restaurantMenuItems = pgTable(
  'restaurant_menu_items',
  {
    id: uuid().defaultRandom().primaryKey(),
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    description: text(),
    price: integer(),
  },
  (table) => [
    index('restaurant_menu_items_restaurant_id_idx').on(table.restaurantId),
    check(
      'restaurant_menu_items_name_check',
      sql`length(trim(${table.name})) > 0`,
    ),
    check('restaurant_menu_items_price_check', sql`${table.price} >= 0`),
  ],
).enableRLS();

export const restaurantImages = pgTable(
  'restaurant_images',
  {
    id: uuid().defaultRandom().primaryKey(),
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    storageKey: text('storage_key'),
    imageUrl: text('image_url').notNull(),
    altText: text('alt_text'),
    sortOrder: integer('sort_order').notNull().default(0),
    isCover: boolean('is_cover').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('restaurant_images_cover_lookup_idx').on(
      table.restaurantId,
      table.isCover.desc(),
      table.sortOrder,
    ),
    uniqueIndex('restaurant_images_one_cover_per_restaurant')
      .on(table.restaurantId)
      .where(sql`${table.isCover} = true`),
  ],
).enableRLS();

export const userRole = pgEnum('user_role', ['user', 'admin']);

export const users = pgTable('users', {
  id: uuid().defaultRandom().primaryKey(),
  email: text().notNull().unique(),
  passwordHash: text('password_hash'),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  bio: text(),
  role: userRole().notNull().default('user'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}).enableRLS();

export const feedbacks = pgTable(
  'feedbacks',
  {
    id: uuid().defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    content: text().notNull(),
    contact: text(),
    pageUrl: text('page_url'),
    status: text().$type<'new' | 'in_progress' | 'resolved'>().notNull().default('new'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('feedbacks_status_check', sql`${table.status} in ('new', 'in_progress', 'resolved')`),
    check('feedbacks_content_length_check', sql`char_length(btrim(${table.content})) between 10 and 5000`),
    check('feedbacks_contact_length_check', sql`char_length(${table.contact}) <= 255`),
    index('feedbacks_created_at_idx').on(table.createdAt),
    index('feedbacks_status_created_at_idx').on(table.status, table.createdAt),
  ],
).enableRLS();

export const userIdentities = pgTable(
  'user_identities',
  {
    id: uuid().defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text().notNull(),
    // Google stores the verified ID token's sub claim here, not the email.
    providerUserId: text('provider_user_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('user_identities_provider_user_id_uq').on(
      table.provider,
      table.providerUserId,
    ),
    index('user_identities_user_id_idx').on(table.userId),
  ],
).enableRLS();

export const refreshTokenFamilies = pgTable(
  'refresh_token_families',
  {
    id: text().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => [index('refresh_token_families_user_id_idx').on(table.userId)],
).enableRLS();

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: text().primaryKey(),
    familyId: text('family_id')
      .notNull()
      .references(() => refreshTokenFamilies.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    familyExpiresAt: timestamp('family_expires_at', {
      withTimezone: true,
    }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    claims: jsonb().$type<Record<string, unknown>>(),
  },
  (table) => [
    index('refresh_tokens_family_id_idx').on(table.familyId),
    index('refresh_tokens_user_id_idx').on(table.userId),
  ],
).enableRLS();

export const reviews = pgTable(
  'reviews',
  {
    id: uuid().defaultRandom().primaryKey(),
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rating: integer().notNull(),
    reviewerType: text('reviewer_type').notNull().default('local'),
    content: text().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'reviews_rating_range_check',
      sql`${table.rating} >= 1 and ${table.rating} <= 5`,
    ),
    check(
      'reviews_reviewer_type_check',
      sql`${table.reviewerType} in ('local', 'tourist')`,
    ),
    index('reviews_restaurant_created_at_idx').on(
      table.restaurantId,
      table.createdAt,
    ),
    index('reviews_user_id_idx').on(table.userId),
  ],
).enableRLS();

export const restaurantFavourites = pgTable(
  'restaurant_favourites',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.restaurantId] }),
    index('restaurant_favourites_restaurant_id_idx').on(table.restaurantId),
  ],
).enableRLS();

export const catalog = pgTable(
  'catalog',
  {
    id: uuid().defaultRandom().primaryKey(),
    type: text().$type<'TAG' | 'AMENITY'>().notNull(),
    label: text().notNull(),
    // Tên icon lấy từ lucide-react dynamic icon.
    icon: text(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('catalog_type_check', sql`${table.type} in ('TAG', 'AMENITY')`),
    uniqueIndex('catalog_type_label_uq').on(table.type, table.label),
  ],
).enableRLS();

export const restaurantCatalog = pgTable(
  'restaurants_catalogs',
  {
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    catalogId: uuid('catalog_id')
      .notNull()
      .references(() => catalog.id, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({ columns: [table.restaurantId, table.catalogId] }),
    index('restaurant_catalog_catalog_id_idx').on(table.catalogId),
  ],
).enableRLS();

export const categories = pgTable(
  'categories',
  {
    id: uuid().defaultRandom().primaryKey(),
    type: text().$type<'DISH' | 'VENUE_TYPE' | 'SERVICE_STYLE'>().notNull(),
    label: text().notNull(),
    slug: text().notNull(),
    image: text(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('categories_label_uq').on(table.label),
    uniqueIndex('categories_slug_uq').on(table.slug),
    check('categories_type_check', sql`${table.type} in ('DISH', 'VENUE_TYPE', 'SERVICE_STYLE')`),
  ],
).enableRLS();

export const restaurantCategories = pgTable(
  'restaurant_categories',
  {
    restaurantId: uuid('restaurant_id').notNull().references(() => restaurants.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({ columns: [table.restaurantId, table.categoryId] }),
    index('restaurant_categories_category_id_idx').on(table.categoryId),
  ],
).enableRLS();

export const categoriesRelations = relations(categories, ({ many }) => ({
  restaurants: many(restaurantCategories),
}));

export const restaurantCategoriesRelations = relations(restaurantCategories, ({ one }) => ({
  restaurant: one(restaurants, { fields: [restaurantCategories.restaurantId], references: [restaurants.id] }),
  category: one(categories, { fields: [restaurantCategories.categoryId], references: [categories.id] }),
}));

export const wardsRelations = relations(wards, ({ many }) => ({
  restaurants: many(restaurants),
}));

export const restaurantsRelations = relations(restaurants, ({ one, many }) => ({
  ward: one(wards, { fields: [restaurants.wardId], references: [wards.id] }),
  images: many(restaurantImages),
  menuItems: many(restaurantMenuItems),
  reviews: many(reviews),
  favourites: many(restaurantFavourites),
  catalogs: many(restaurantCatalog),
  categories: many(restaurantCategories),
}));

export const restaurantImagesRelations = relations(
  restaurantImages,
  ({ one }) => ({
    restaurant: one(restaurants, {
      fields: [restaurantImages.restaurantId],
      references: [restaurants.id],
    }),
  }),
);

export const restaurantMenuItemsRelations = relations(
  restaurantMenuItems,
  ({ one }) => ({
    restaurant: one(restaurants, {
      fields: [restaurantMenuItems.restaurantId],
      references: [restaurants.id],
    }),
  }),
);

export const usersRelations = relations(users, ({ many }) => ({
  identities: many(userIdentities),
  reviews: many(reviews),
  favourites: many(restaurantFavourites),
  refreshTokenFamilies: many(refreshTokenFamilies),
  refreshTokens: many(refreshTokens),
}));

export const userIdentitiesRelations = relations(userIdentities, ({ one }) => ({
  user: one(users, {
    fields: [userIdentities.userId],
    references: [users.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  restaurant: one(restaurants, {
    fields: [reviews.restaurantId],
    references: [restaurants.id],
  }),
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
}));

export const restaurantFavouritesRelations = relations(
  restaurantFavourites,
  ({ one }) => ({
    restaurant: one(restaurants, {
      fields: [restaurantFavourites.restaurantId],
      references: [restaurants.id],
    }),
    user: one(users, {
      fields: [restaurantFavourites.userId],
      references: [users.id],
    }),
  }),
);

export const catalogRelations = relations(catalog, ({ many }) => ({
  restaurants: many(restaurantCatalog),
}));

export const restaurantCatalogRelations = relations(
  restaurantCatalog,
  ({ one }) => ({
    restaurant: one(restaurants, {
      fields: [restaurantCatalog.restaurantId],
      references: [restaurants.id],
    }),
    catalog: one(catalog, {
      fields: [restaurantCatalog.catalogId],
      references: [catalog.id],
    }),
  }),
);

export const refreshTokenFamiliesRelations = relations(
  refreshTokenFamilies,
  ({ one, many }) => ({
    user: one(users, {
      fields: [refreshTokenFamilies.userId],
      references: [users.id],
    }),
    tokens: many(refreshTokens),
  }),
);

export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
  user: one(users, { fields: [refreshTokens.userId], references: [users.id] }),
  family: one(refreshTokenFamilies, {
    fields: [refreshTokens.familyId],
    references: [refreshTokenFamilies.id],
  }),
}));

export type Restaurant = typeof restaurants.$inferSelect;
export type RestaurantMenuItem = typeof restaurantMenuItems.$inferSelect;
export type Catalog = typeof catalog.$inferSelect;
export type NewCatalog = typeof catalog.$inferInsert;
export type RestaurantCatalog = typeof restaurantCatalog.$inferSelect;
export type Ward = typeof wards.$inferSelect;
export type NewRestaurant = typeof restaurants.$inferInsert;
export type RestaurantImage = typeof restaurantImages.$inferSelect;
export type NewRestaurantImage = typeof restaurantImages.$inferInsert;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserIdentity = typeof userIdentities.$inferSelect;
export type NewUserIdentity = typeof userIdentities.$inferInsert;
export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;
export type RestaurantFavourite = typeof restaurantFavourites.$inferSelect;
export type NewRestaurantFavourite = typeof restaurantFavourites.$inferInsert;

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type RestaurantCategory = typeof restaurantCategories.$inferSelect;
