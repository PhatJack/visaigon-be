import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination/pagination.dto.js';

const fields = {
  name: z.string().trim().min(1).max(200),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(220)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(5000).nullable(),
  address: z.string().trim().min(1).max(500),
  wardId: z.uuid().nullable(),
  minPrice: z.number().int().nonnegative().nullable(),
  maxPrice: z.number().int().nonnegative().nullable(),
  menu: z.url().nullable(),
  latitude: z
    .string()
    .regex(/^-?\d{1,3}(\.\d{1,7})?$/)
    .nullable(),
  longitude: z
    .string()
    .regex(/^-?\d{1,3}(\.\d{1,7})?$/)
    .nullable(),
  phone: z.string().max(50).nullable(),
  website: z.url().nullable(),
  isPublished: z.boolean(),
};

const restaurantFieldsSchema = z.strictObject({
  ...fields,
  description: fields.description.optional(),
  wardId: fields.wardId.optional(),
  minPrice: fields.minPrice.optional(),
  maxPrice: fields.maxPrice.optional(),
  menu: fields.menu.optional(),
  latitude: fields.latitude.optional(),
  longitude: fields.longitude.optional(),
  phone: fields.phone.optional(),
  website: fields.website.optional(),
  isPublished: fields.isPublished.optional(),
});
const catalogIds = z
  .array(z.uuid())
  .refine(
    (ids) => new Set(ids).size === ids.length,
    'Catalog IDs must be unique',
  );
export const createRestaurantSchema = restaurantFieldsSchema.extend({
  tagIds: catalogIds.optional(),
  amenityIds: catalogIds.optional(),
});
export type CreateRestaurant = z.infer<typeof createRestaurantSchema>;

export const updateRestaurantSchema = createRestaurantSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'No fields to update');
export type UpdateRestaurant = z.infer<typeof updateRestaurantSchema>;

export const restaurantAdminListSchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  after: z.uuid().optional(),
});
export const restaurantAdminPageSchema = paginationQuerySchema.extend({
  search: z.string().trim().max(200).default(''),
  status: z.enum(['all', 'published', 'draft']).default('all'),
});
export type RestaurantAdminPageQuery = z.infer<
  typeof restaurantAdminPageSchema
>;
export type RestaurantAdminListQuery = z.infer<
  typeof restaurantAdminListSchema
>;

const filterIds = z.string().max(4000).optional().transform((value, ctx) => {
  if (!value) return [];
  const ids = value.split(',');
  if (ids.length > 100 || ids.some((id) => !z.uuid().safeParse(id).success)) {
    ctx.addIssue({ code: 'custom', message: 'Invalid catalog IDs' });
    return z.NEVER;
  }
  return [...new Set(ids)];
});

export const restaurantListSchema = paginationQuerySchema.extend({
  search: z.string().trim().max(200).default(''),
  wardId: z.uuid().optional(),
  amenityIds: filterIds,
  tagIds: filterIds,
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
}).refine((query) => (query.latitude === undefined) === (query.longitude === undefined), {
  message: 'Latitude and longitude must be provided together',
});
export type RestaurantListQuery = z.infer<typeof restaurantListSchema>;
