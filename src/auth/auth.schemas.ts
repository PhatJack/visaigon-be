import { z } from 'zod';

export const registerSchema = z.strictObject({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8).max(128),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const signInSchema = z.strictObject({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(128),
});
export type SignInInput = z.infer<typeof signInSchema>;
