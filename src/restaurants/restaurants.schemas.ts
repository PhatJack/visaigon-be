import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination/pagination.dto.js';

const openingHour = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d(?::00)?$/, 'Use HH:mm')
  .nullable();
export const restaurantMenuItemSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  price: z.number().int().min(0).max(2147483647).nullable().optional(),
});

function validateOpeningHours(value: {
  openingTime?: string | null;
  closingTime?: string | null;
}) {
  if (value.openingTime === undefined && value.closingTime === undefined)
    return true;
  // PATCH sends both fields together, including nulls when clearing the hours.
  return (
    value.openingTime !== undefined &&
    value.closingTime !== undefined &&
    (value.openingTime === null) === (value.closingTime === null)
  );
}
const openingHoursError = {
  path: ['closingTime'],
  message: 'Provide both openingTime and closingTime, or set both to null',
};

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
  openingTime: openingHour,
  closingTime: openingHour,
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
  hasMichelinStar: z.boolean().optional(),
  isPublished: z.boolean(),
};

const restaurantFieldsSchema = z.strictObject({
  ...fields,
  description: fields.description.optional(),
  wardId: fields.wardId.optional(),
  minPrice: fields.minPrice.optional(),
  maxPrice: fields.maxPrice.optional(),
  menu: fields.menu.optional(),
  openingTime: fields.openingTime.optional(),
  closingTime: fields.closingTime.optional(),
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
const restaurantInputSchema = restaurantFieldsSchema.extend({
  categoryIds: catalogIds.optional(),
  tagIds: catalogIds.optional(),
  amenityIds: catalogIds.optional(),
  menuItems: z.array(restaurantMenuItemSchema).max(100).optional(),
});
export const createRestaurantSchema = restaurantInputSchema.refine(
  validateOpeningHours,
  openingHoursError,
);
export type CreateRestaurant = z.infer<typeof createRestaurantSchema>;

export const updateRestaurantSchema = restaurantInputSchema
  .partial()
  .refine(validateOpeningHours, openingHoursError)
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
  categoryIds: filterIds,
  tagIds: filterIds,
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
}).refine((query) => (query.latitude === undefined) === (query.longitude === undefined), {
  message: 'Latitude and longitude must be provided together',
});
export type RestaurantListQuery = z.infer<typeof restaurantListSchema>;
