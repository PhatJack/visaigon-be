import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Authenticate,
  CurrentUser,
  Public,
  RefreshTokenError,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { API_PREFIX } from '../common/api-prefix.js';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './auth.types.js';
import {
  ACCESS_TOKEN_COOKIE,
  getRefreshTokenCookie,
  REFRESH_TOKEN_COOKIE,
  IS_LOGGED_IN_COOKIE,
} from './auth-cookie.js';
import { parseTokenTtlMs } from './token-ttl.js';
import {
  registerSchema,
  signInSchema,
  type RegisterInput,
  type SignInInput,
} from './auth.schemas.js';

@Public()
@ApiTags('Xác thực')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  @ApiOperation({
    summary: 'Đăng ký tài khoản',
    description:
      'Tạo tài khoản người dùng mới, lấy tên hiển thị từ email và gửi access token qua cookie HttpOnly.',
  })
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  async register(
    @Body({ schema: registerSchema }) body: RegisterInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.register(body);
    this.setTokenCookies(
      response,
      result.accessToken,
      result.refreshToken,
      result.expiresIn,
    );
    return { user: result.user };
  }

  @Post('sign-in')
  @ApiOperation({
    summary: 'Đăng nhập',
    description:
      'Xác thực email và mật khẩu, sau đó gửi access token qua cookie HttpOnly.',
  })
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async signIn(
    @Body({ schema: signInSchema }) body: SignInInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.signIn(body);
    this.setTokenCookies(
      response,
      result.accessToken,
      result.refreshToken,
      result.expiresIn,
    );
    return { user: result.user };
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Làm mới access token',
    description:
      'Đổi refresh token trong cookie HttpOnly lấy access token và refresh token mới. Mỗi refresh token chỉ dùng được một lần.',
  })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken = getRefreshTokenCookie(request.headers.cookie);
    if (!refreshToken) {
      this.clearTokenCookies(response);
      throw new UnauthorizedException({
        code: 'AUTH_REFRESH_TOKEN_MISSING',
        message: 'Refresh token is missing',
      });
    }

    try {
      const result = await this.auth.refresh(refreshToken);
      this.setTokenCookies(
        response,
        result.accessToken,
        result.refreshToken,
        result.expiresIn,
      );
      return { refreshed: true };
    } catch (error) {
      if (error instanceof RefreshTokenError) {
        this.clearTokenCookies(response);
        const codes = {
          invalid: 'AUTH_REFRESH_TOKEN_INVALID',
          expired: 'AUTH_REFRESH_TOKEN_EXPIRED',
          reused: 'AUTH_REFRESH_TOKEN_REUSED',
        } as const;
        throw new UnauthorizedException({
          code: codes[error.reason],
          message: 'Refresh token is invalid or expired',
        });
      }
      throw error;
    }
  }

  @Post('sign-out')
  @HttpCode(200)
  @Authenticate()
  @Can.Anyone()
  @ApiOperation({
    summary: 'Đăng xuất',
    description: 'Thu hồi refresh token của tài khoản và xóa cookie xác thực.',
  })
  async signOut(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.signOut(user.id);
    this.clearTokenCookies(response);
    return { signedOut: true };
  }

  private setTokenCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
    expiresIn: number,
  ) {
    const sameSite =
      process.env.AUTH_COOKIE_SAME_SITE === 'none' ? 'none' : 'lax';
    const cookieBase = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
      sameSite,
    } as const;

    response.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      ...cookieBase,
      path: '/',
      maxAge: expiresIn * 1000,
    });
    response.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      ...cookieBase,
      path: `/${API_PREFIX}/auth`,
      maxAge: this.getSessionMaxAge() * 1000,
    });
    response.cookie(IS_LOGGED_IN_COOKIE, 'true', {
      ...cookieBase,
      httpOnly: false,
      path: '/',
      maxAge: this.getSessionMaxAge() * 1000,
    });
  }

  private getSessionMaxAge() {
    return Math.floor(parseTokenTtlMs(
      this.config.getOrThrow<string>('REFRESH_TOKEN_TTL_MS'),
      'REFRESH_TOKEN_TTL_MS',
    ) / 1000);
  }

  private clearTokenCookies(response: Response) {
    const sameSite =
      process.env.AUTH_COOKIE_SAME_SITE === 'none' ? 'none' : 'lax';
    const cookieBase = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
      sameSite,
    } as const;

    response.clearCookie(ACCESS_TOKEN_COOKIE, { ...cookieBase, path: '/' });
    response.clearCookie(REFRESH_TOKEN_COOKIE, {
      ...cookieBase,
      path: `/${API_PREFIX}/auth`,
    });
    response.clearCookie(IS_LOGGED_IN_COOKIE, {
      ...cookieBase,
      httpOnly: false,
      path: '/',
    });
  }
}
