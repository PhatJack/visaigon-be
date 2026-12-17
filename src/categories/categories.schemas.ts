import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination/pagination.dto.js';

export const categoryTypeSchema = z.enum([
  'DISH',
  'VENUE_TYPE',
  'SERVICE_STYLE',
]);
export const categoryQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(200).default(''),
  type: categoryTypeSchema.optional(),
});
export const categorySchema = z.strictObject({
  type: categoryTypeSchema,
  label: z.string().trim().min(1).max(100),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(220)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  image: z.string().nullable().optional(),
});
export type CategoryQuery = z.infer<typeof categoryQuerySchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
