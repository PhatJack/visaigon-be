import type { User } from '../db/schema.js';

export type AuthUser = Pick<
  User,
  'id' | 'email' | 'displayName' | 'avatarUrl' | 'role'
>;

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    refreshTokens: false;
  }
}
