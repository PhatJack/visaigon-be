import { Module } from '@nestjs/common';
import { MailModule } from '@nestjs/mail';
import { PasswordResetController } from './password-reset.controller.js';
import { PasswordResetRepository } from './password-reset.repository.js';
import { PasswordRecoveryService } from './password-reset.service.js';
import { ResendMailTransport } from './resend-mail.transport.js';
import { PasswordHashService } from './password-hash.service.js';

@Module({
  imports: [
    MailModule.forRoot({
      transport: ResendMailTransport,
      retry: false,
      isGlobal: false,
    }),
  ],
  controllers: [PasswordResetController],
  providers: [PasswordHashService, PasswordRecoveryService, PasswordResetRepository],
})
export class PasswordResetModule {}
