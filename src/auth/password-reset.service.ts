import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordHashService } from './password-hash.service.js';
import { html, Mailer } from '@nestjs/mail';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { PasswordResetRepository } from './password-reset.repository.js';

type ResetAccount = { id: string; email: string; passwordHash: string | null };

@Injectable()
export class PasswordRecoveryService {
  private readonly logger = new Logger(PasswordRecoveryService.name);

  constructor(
    private readonly accounts: PasswordResetRepository,
    private readonly passwords: PasswordHashService,
    private readonly config: ConfigService,
    private readonly mailer: Mailer,
  ) {}

  async request(email: string) {
    const from = this.config.get<string>('RESEND_FROM');
    if (!this.config.get<string>('RESEND_API_KEY') || !from) {
      throw new ServiceUnavailableException({
        code: 'AUTH_EMAIL_NOT_CONFIGURED',
        message: 'Dịch vụ gửi email chưa được cấu hình.',
      });
    }

    const account = await this.accounts.findByEmail(email);
    if (account?.passwordHash) {
      const nonce = randomBytes(32).toString('base64url');
      const token = `${account.id}.${nonce}.${this.signature(account, nonce).toString('base64url')}`;
      const url = new URL(
        '/reset-password',
        this.config.getOrThrow<string>('APP_URL'),
      );
      url.searchParams.set('token', token);
      try {
        await this.mailer.send({
          from,
          to: account.email,
          subject: 'Đặt lại mật khẩu Ăn đâu ta',
          html: html`<h2>Đặt lại mật khẩu</h2>
            <p>Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản Ăn đâu ta.</p>
            <p><a href="${url.toString()}">Đặt lại mật khẩu</a></p>
            <p>Link sẽ mất hiệu lực sau khi mật khẩu được thay đổi.</p>
            <p>Nếu bạn không yêu cầu, bạn có thể bỏ qua email này.</p>`,
          text: `Đặt lại mật khẩu Ăn đâu ta: ${url.toString()}\nLink sẽ mất hiệu lực sau khi mật khẩu được thay đổi. Nếu bạn không yêu cầu, hãy bỏ qua email này.`,
        });
      } catch {
        // Keep reset links and provider details out of logs and API responses.
        this.logger.error(
          'Resend could not deliver a password reset email. Check mail configuration and provider status.',
        );
        throw new ServiceUnavailableException({
          code: 'AUTH_EMAIL_SEND_FAILED',
          message: 'Không thể gửi email. Vui lòng thử lại sau.',
        });
      }
    }
    return { requested: true };
  }

  async reset(token: string, password: string) {
    const [id, nonce, encodedSignature, extra] = token.split('.');
    if (
      extra !== undefined ||
      !z.uuid().safeParse(id).success ||
      !nonce ||
      !/^[A-Za-z0-9_-]{43}$/.test(nonce) ||
      !encodedSignature ||
      !/^[A-Za-z0-9_-]{43}$/.test(encodedSignature)
    ) {
      throw this.invalidLink();
    }
    const account = await this.accounts.findById(id);
    if (!account?.passwordHash) throw this.invalidLink();
    const expected = this.signature(account, nonce);
    const supplied = Buffer.from(encodedSignature, 'base64url');
    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    ) {
      throw this.invalidLink();
    }

    const passwordHash = await this.passwords.hash(password);
    // Compare the original hash in the UPDATE so simultaneous submissions cannot reuse a link.
    if (
      !(await this.accounts.replacePassword(
        account.id,
        account.passwordHash,
        passwordHash,
      ))
    ) {
      throw this.invalidLink();
    }
    return { reset: true };
  }

  private signature(account: ResetAccount, nonce: string) {
    // Purpose-bound signature; no expiry or extra storage. Email/password changes invalidate links.
    return createHmac('sha256', this.config.getOrThrow<string>('JWT_SECRET'))
      .update(
        JSON.stringify([
          'adt-password-reset',
          account.id,
          account.email,
          account.passwordHash,
          nonce,
        ]),
      )
      .digest();
  }

  private invalidLink() {
    return new BadRequestException({
      code: 'AUTH_RESET_LINK_INVALID',
      message: 'Link đặt lại mật khẩu không hợp lệ hoặc đã được sử dụng.',
    });
  }
}
