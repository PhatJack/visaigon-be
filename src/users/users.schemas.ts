import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination/pagination.dto.js';

export const adminUsersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(200).default(''),
  role: z.enum(['all', 'user', 'admin']).default('all'),
});
export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;
export const updateUserRoleSchema = z.strictObject({
  role: z.enum(['user', 'admin']),
});
export type UpdateUserRole = z.infer<typeof updateUserRoleSchema>;

export const updateProfileSchema = z
  .strictObject({
    displayName: z.string().trim().min(1).max(100).optional(),
    avatarUrl: z.url().nullable().optional(),
    bio: z.string().trim().max(500).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'No fields to update');
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
