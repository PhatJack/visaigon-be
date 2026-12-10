import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination/pagination.dto.js';

export const categoryQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(200).default(''),
});
export const categorySchema = z.strictObject({
  label: z.string().trim().min(1).max(100),
  icon: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[A-Z][A-Za-z0-9]*$/)
    .nullable()
    .optional(),
});
export type CategoryQuery = z.infer<typeof categoryQuerySchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
