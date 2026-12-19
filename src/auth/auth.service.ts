import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { PasswordHashService } from './password-hash.service.js';
import { UsersRepository } from '../users/users.repository.js';
import type { RegisterInput } from './auth.schemas.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwords: PasswordHashService,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterInput) {
    try {
      const user = await this.users.create({
        email: input.email,
        displayName: input.email.split('@')[0],
        avatarUrl:
          'https://pub-0c6b55d55ad44a84b7b68a69d41e6896.r2.dev/default_avatar.png',
        passwordHash: await this.passwords.hash(input.password),
      });
      return {
        user,
        ...(await this.tokens.issue(user.id, { method: 'password' })),
      };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException({
          code: 'AUTH_EMAIL_ALREADY_REGISTERED',
          message: 'Email is already registered',
        });
      }
      throw error;
    }
  }

  async signIn(input: { email: string; password: string }) {
    const startedAt = performance.now();
    const found = await this.users.findCredentials(input.email);
    const lookupAt = performance.now();
    const valid = await this.passwords.verify(
      input.password,
      found?.passwordHash,
    );
    const verifiedAt = performance.now();
    if (!valid || !found) {
      throw new UnauthorizedException({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    if (found.passwordHash && this.passwords.needsRehash(found.passwordHash, input.password)) {
      await this.users.updatePasswordHash(
        found.id,
        await this.passwords.hash(input.password),
        found.passwordHash,
      );
    }

    const rehashedAt = performance.now();
    const { passwordHash: _passwordHash, ...user } = found;
    const tokens = await this.tokens.issue(user.id, { method: 'password' });
    const issuedAt = performance.now();
    return {
      user,
      ...tokens,
      timings: {
        auth_lookup: lookupAt - startedAt,
        auth_verify: verifiedAt - lookupAt,
        auth_rehash: rehashedAt - verifiedAt,
        auth_issue: issuedAt - rehashedAt,
        auth_total: issuedAt - startedAt,
      },
    };
  }

  refresh(refreshToken: string) {
    return this.tokens.refresh(refreshToken);
  }

  signOut(userId: string) {
    return this.tokens.revokeAll(userId);
  }

  private isUniqueViolation(error: unknown): boolean {
    let current: unknown = error;
    while (current && typeof current === 'object') {
      if ('code' in current && current.code === '23505') return true;
      current = 'cause' in current ? current.cause : undefined;
    }
    return false;
  }
}
