import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination/pagination.dto.js';

export const categoryQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(200).default(''),
});
export const categorySchema = z.strictObject({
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
