import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination/pagination.dto.js';

export const feedbackStatusSchema = z.enum(['new', 'in_progress', 'resolved']);
export const createFeedbackSchema = z.strictObject({
  content: z.string().trim().min(10).max(5000),
  contact: z
    .string()
    .trim()
    .max(255)
    .optional()
    .transform((value) => value || null),
  pageUrl: z
    .string()
    .max(2048)
    .regex(/^\/(?!\/)[^?#\\\s]*$/)
    .optional(),
});
export const adminFeedbacksQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['all', 'new', 'in_progress', 'resolved']).default('all'),
  search: z.string().trim().max(200).default(''),
});
export const updateFeedbackStatusSchema = z.strictObject({
  status: feedbackStatusSchema,
});
export type CreateFeedback = z.infer<typeof createFeedbackSchema>;
export type AdminFeedbacksQuery = z.infer<typeof adminFeedbacksQuerySchema>;
export type FeedbackStatus = z.infer<typeof feedbackStatusSchema>;
