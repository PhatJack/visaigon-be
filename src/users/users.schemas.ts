import { z } from 'zod';

export const updateProfileSchema = z
  .strictObject({
    displayName: z.string().trim().min(1).max(100).optional(),
    avatarUrl: z.url().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'No fields to update');
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
