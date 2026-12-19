import { Body, Controller, Header, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { PasswordRecoveryService } from './password-reset.service.js';
import { newPasswordSchema } from './auth.schemas.js';

const forgotPasswordSchema = z.strictObject({
  email: z.email().trim().toLowerCase(),
});
const resetPasswordSchema = z.strictObject({
  token: z.string().min(1).max(512),
  password: newPasswordSchema,
});

@Public()
@ApiTags('Xác thực')
@Controller('auth')
export class PasswordResetController {
  constructor(private readonly recovery: PasswordRecoveryService) {}

  @Post('forgot-password')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Gửi link đặt lại mật khẩu qua email' })
  forgotPassword(
    @Body({ schema: forgotPasswordSchema })
    body: z.infer<typeof forgotPasswordSchema>,
  ) {
    return this.recovery.request(body.email);
  }

  @Post('reset-password')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Đặt lại mật khẩu bằng link trong email' })
  resetPassword(
    @Body({ schema: resetPasswordSchema })
    body: z.infer<typeof resetPasswordSchema>,
  ) {
    return this.recovery.reset(body.token, body.password);
  }
}
