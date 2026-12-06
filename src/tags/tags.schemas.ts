import { z } from 'zod';

export const createTagSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
});
export type CreateTag = z.infer<typeof createTagSchema>;

export const updateTagSchema = createTagSchema;
