import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  pgEnum,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const wards = pgTable('wards', {
  id: uuid().defaultRandom().primaryKey(),
  code: text().notNull().unique(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  fullName: text('full_name').notNull(),
  type: text().$type<'WARD' | 'COMMUNE' | 'SPECIAL_ZONE'>().notNull(),
  typeLabel: text('type_label').notNull(),
}).enableRLS();

export const restaurants = pgTable('restaurants', {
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
  latitude: numeric({ precision: 10, scale: 7 }),
  longitude: numeric({ precision: 10, scale: 7 }),
  phone: text(),
  website: text(),
  isPublished: boolean('is_published').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}).enableRLS();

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
    index('restaurant_images_restaurant_id_idx').on(table.restaurantId),
  ],
).enableRLS();

export const userRole = pgEnum('user_role', ['user', 'admin']);

export const users = pgTable('users', {
  id: uuid().defaultRandom().primaryKey(),
  email: text().notNull().unique(),
  passwordHash: text('password_hash'),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  role: userRole().notNull().default('user'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}).enableRLS();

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
    id: uuid().defaultRandom().primaryKey(),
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
    uniqueIndex('restaurant_favourites_user_restaurant_uq').on(
      table.userId,
      table.restaurantId,
    ),
    index('restaurant_favourites_restaurant_id_idx').on(table.restaurantId),
  ],
).enableRLS();

export const restaurantTags = pgTable(
  'restaurant_tags',
  {
    id: uuid().defaultRandom().primaryKey(),
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('restaurant_tags_restaurant_name_uq').on(
      table.restaurantId,
      table.name,
    ),
    index('restaurant_tags_name_idx').on(table.name),
  ],
).enableRLS();

export const restaurantAmenities = pgTable(
  'restaurant_amenities',
  {
    id: uuid().defaultRandom().primaryKey(),
    restaurantId: uuid('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    // Tên icon được lấy từ lucide-react dynamic icon, ví dụ: wifi, car, air-vent.
    icon: text().notNull(),
    label: text().notNull(),
  },
  (table) => [index('restaurant_amenities_restaurant_id_idx').on(table.restaurantId)],
).enableRLS();

export type Restaurant = typeof restaurants.$inferSelect;
export type RestaurantAmenity = typeof restaurantAmenities.$inferSelect;
export type NewRestaurantAmenity = typeof restaurantAmenities.$inferInsert;
export type Ward = typeof wards.$inferSelect;
export type NewRestaurant = typeof restaurants.$inferInsert;
export type RestaurantImage = typeof restaurantImages.$inferSelect;
export type NewRestaurantImage = typeof restaurantImages.$inferInsert;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;
export type RestaurantFavourite = typeof restaurantFavourites.$inferSelect;
export type NewRestaurantFavourite = typeof restaurantFavourites.$inferInsert;
export type RestaurantTag = typeof restaurantTags.$inferSelect;
export type NewRestaurantTag = typeof restaurantTags.$inferInsert;
