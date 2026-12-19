import { z } from 'zod';

export const newPasswordSchema = z.string().min(8).max(128).refine(
  (value) => Buffer.byteLength(value.normalize('NFKC'), 'utf8') <= 72,
  'Mật khẩu tối đa 72 byte; ký tự có dấu có thể chiếm nhiều byte.',
);

export const registerSchema = z.strictObject({
  email: z.email().trim().toLowerCase(),
  password: newPasswordSchema,
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const signInSchema = z.strictObject({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(128),
});
export type SignInInput = z.infer<typeof signInSchema>;
