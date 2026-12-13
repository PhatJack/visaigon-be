import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MailTransport,
  ResendTransport,
  type MailMessage,
  type MailTransportSendOptions,
} from '@nestjs/mail';

@Injectable()
export class ResendMailTransport extends MailTransport {
  constructor(private readonly config: ConfigService) {
    super();
  }

  send(message: MailMessage, options: MailTransportSendOptions) {
    // Resolve credentials only when sending, so missing mail config does not stop the API.
    const transport = new ResendTransport({
      apiKey: this.config.getOrThrow<string>('RESEND_API_KEY'),
      timeout: 10_000,
    });
    return transport.send(message, options);
  }
}
