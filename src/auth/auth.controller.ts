import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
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
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiOperation({
    summary: 'Đăng ký tài khoản',
    description:
      'Tạo tài khoản người dùng mới. Tên hiển thị được lấy từ phần trước ký tự @ trong email.',
  })
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  register(@Body({ schema: registerSchema }) body: RegisterInput) {
    return this.auth.register(body);
  }

  @Post('sign-in')
  @ApiOperation({
    summary: 'Đăng nhập',
    description: 'Xác thực email và mật khẩu, sau đó trả về JWT bearer token.',
  })
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  signIn(@Body({ schema: signInSchema }) body: SignInInput) {
    return this.auth.signIn(body);
  }
}
