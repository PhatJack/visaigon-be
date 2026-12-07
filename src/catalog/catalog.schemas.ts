import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination/pagination.dto.js';
export const catalogQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(200).default(''),
});
export type CatalogQuery = z.infer<typeof catalogQuerySchema>;
export const tagSchema = z.strictObject({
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
export const amenitySchema = z.strictObject({
  label: z.string().trim().min(1).max(200),
  icon: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[A-Z][A-Za-z0-9]*$/)
    .nullable()
    .optional(),
});
export type TagInput = z.infer<typeof tagSchema>;
export type AmenityInput = z.infer<typeof amenitySchema>;
