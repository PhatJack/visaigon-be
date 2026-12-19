import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { DrizzleRefreshTokenStore } from './drizzle-refresh-token.store.js';
import { GoogleAuthService } from './google-auth.service.js';
import { GoogleIdentitiesRepository } from './google-identities.repository.js';
import { PasswordResetModule } from './password-reset.module.js';
import { PasswordHashService } from './password-hash.service.js';

@Module({
  imports: [UsersModule, PasswordResetModule],
  controllers: [AuthController],
  providers: [PasswordHashService, AuthService, JwtAuthProvider, DrizzleRefreshTokenStore, GoogleAuthService, GoogleIdentitiesRepository],
})
export class AuthModule {}
