import { z } from 'zod';

export const createReviewSchema = z.strictObject({
  rating: z.number().int().min(1).max(5),
  reviewerType: z.enum(['local', 'tourist']).default('local'),
  content: z.string().trim().min(1).max(5000),
});
export type CreateReview = z.infer<typeof createReviewSchema>;

export const updateReviewSchema = z
  .strictObject({
    rating: z.number().int().min(1).max(5).optional(),
    reviewerType: z.enum(['local', 'tourist']).optional(),
    content: z.string().trim().min(1).max(5000).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'No fields to update');
export type UpdateReview = z.infer<typeof updateReviewSchema>;
