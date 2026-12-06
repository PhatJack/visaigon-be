import { Injectable, type ExecutionContext } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { UsersRepository } from '../users/users.repository.js';
import type { AuthUser } from './auth.types.js';
import type { Request } from 'express';
import { getAccessTokenCookie } from './auth-cookie.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  authenticate(context: ExecutionContext) {
    if (context.getType() === 'http') {
      const request = context.switchToHttp().getRequest<Request>();
      if (!request.headers.authorization) {
        const accessToken = getAccessTokenCookie(request.headers.cookie);
        if (accessToken) {
          request.headers.authorization = `Bearer ${accessToken}`;
        }
      }
    }

    return super.authenticate(context);
  }

  validate({ sub }: JwtClaims) {
    return sub ? this.users.findById(sub) : null;
  }
}
