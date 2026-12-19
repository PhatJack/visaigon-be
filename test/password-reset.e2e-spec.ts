import {
  Logger,
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule, PasswordHasher } from '@nestjs/authentication';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PasswordResetModule } from '../src/auth/password-reset.module.js';
import { PasswordHashService } from '../src/auth/password-hash.service.js';
import { PasswordResetRepository } from '../src/auth/password-reset.repository.js';
import { ApiExceptionFilter } from '../src/common/response/api-exception.filter.js';
import { ResponseEnvelopeInterceptor } from '../src/common/response/response-envelope.interceptor.js';

describe('Resend password recovery without token storage (e2e)', () => {
  let app: INestApplication<App>;
  let config: ConfigService;
  let passwords: PasswordHashService;
  const hasher = new PasswordHasher({ logN: 10 });
  const id = 'd51e62ef-6967-493e-b0af-a92ad08805d7';
  let account: { id: string; email: string; passwordHash: string | null };
  let sent: {
    to: string[];
    from: string;
    subject: string;
    text: string;
    html: string;
  }[];
  const delivery = vi.fn<typeof fetch>();
  const accounts = {
    findByEmail: vi.fn(async (email: string) =>
      email === account.email ? { ...account } : null,
    ),
    findById: vi.fn(async (userId: string) =>
      userId === account.id ? { ...account } : null,
    ),
    replacePassword: vi.fn(
      async (userId: string, previous: string, next: string) => {
        if (account.id !== userId || account.passwordHash !== previous)
          return false;
        account.passwordHash = next;
        return true;
      },
    ),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              JWT_SECRET: 'reset-test-secret-with-at-least-32-bytes',
              APP_URL: 'http://localhost:3000',
              RESEND_API_KEY: 're_test_key',
              RESEND_FROM: 'Ăn đâu ta <no-reply@example.com>',
            }),
          ],
        }),
        AuthenticationModule.forRoot({}),
        PasswordResetModule,
      ],
    })
      .overrideProvider(PasswordResetRepository)
      .useValue(accounts)
      .overrideProvider(PasswordHasher)
      .useValue(hasher)
      .compile();
    config = module.get(ConfigService);
    passwords = module.get(PasswordHashService);
    app = module.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    app.useGlobalFilters(new ApiExceptionFilter());
    app.useGlobalInterceptors(
      new ResponseEnvelopeInterceptor(module.get(Reflector)),
    );
    await app.init();
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    account = {
      id,
      email: 'reader@example.com',
      passwordHash: await hasher.hash('old-password'),
    };
    sent = [];
    config.set('RESEND_API_KEY', 're_test_key');
    config.set('JWT_SECRET', 'reset-test-secret-with-at-least-32-bytes');
    delivery.mockImplementation(async (input, init) => {
      expect(input).toBe('https://api.resend.com/emails');
      expect(new Headers(init?.headers).get('authorization')).toBe(
        'Bearer re_test_key',
      );
      if (typeof init?.body !== 'string')
        throw new Error('Expected a JSON email body');
      sent.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ id: 'email-id' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', delivery);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  async function requestLink() {
    const result = await request(app.getHttpServer())
      .post('/v1/auth/forgot-password')
      .send({ email: account.email })
      .expect(200);
    expect(result.body).toEqual({ success: true, data: { requested: true } });
    const url = new URL(sent.at(-1)!.text.match(/http:\/\/[^\s]+/)![0]);
    expect(url.origin).toBe('http://localhost:3000');
    expect(url.pathname).toBe('/reset-password');
    return url.searchParams.get('token')!;
  }

  it('sends a Resend email, resets the password, and refuses reuse of the link', async () => {
    const previousHash = account.passwordHash!;
    const token = await requestLink();
    expect(sent[0].subject).toBe('Đặt lại mật khẩu Ăn đâu ta');
    expect(sent[0].text).not.toContain(previousHash);
    expect(sent[0].to).toEqual(['reader@example.com']);
    const result = await request(app.getHttpServer())
      .post('/v1/auth/reset-password')
      .send({ token, password: 'new-password' })
      .expect(200);
    expect(result.body).toEqual({ success: true, data: { reset: true } });
    expect(account.passwordHash).toMatch(/^\$2b\$12\$/);
    expect(await passwords.verify('new-password', account.passwordHash!)).toBe(
      true,
    );
    expect(await passwords.verify('old-password', account.passwordHash!)).toBe(
      false,
    );
    await request(app.getHttpServer())
      .post('/v1/auth/reset-password')
      .send({ token, password: 'another-password' })
      .expect(400);
  });

  it('does not expire the link based on elapsed time', async () => {
    const token = await requestLink();
    vi.spyOn(Date, 'now').mockReturnValue(
      Date.now() + 365 * 24 * 60 * 60 * 1000,
    );
    await request(app.getHttpServer())
      .post('/v1/auth/reset-password')
      .send({ token, password: 'new-password' })
      .expect(200);
  });

  it('returns the same acknowledgement for unknown and Google-only accounts without sending mail', async () => {
    for (const email of ['missing@example.com', account.email]) {
      account.passwordHash = null;
      const result = await request(app.getHttpServer())
        .post('/v1/auth/forgot-password')
        .send({ email })
        .expect(200);
      expect(result.body).toEqual({ success: true, data: { requested: true } });
    }
    expect(delivery).not.toHaveBeenCalled();
  });

  it.each(['signature', 'nonce', 'email-changed', 'different-secret'])(
    'rejects a link with %s before changing the password',
    async (scenario) => {
      let token = await requestLink();
      if (scenario === 'signature') token = `${token.slice(0, -1)}!`;
      if (scenario === 'nonce')
        token = token.replace(token.split('.')[1], 'a'.repeat(43));
      if (scenario === 'email-changed') account.email = 'changed@example.com';
      if (scenario === 'different-secret')
        config.set('JWT_SECRET', 'another-server-secret');
      const result = await request(app.getHttpServer())
        .post('/v1/auth/reset-password')
        .send({ token, password: 'new-password' })
        .expect(400);
      expect(result.body.code).toBe('AUTH_RESET_LINK_INVALID');
      expect(accounts.replacePassword).not.toHaveBeenCalled();
    },
  );

  it('allows only one concurrent use and invalidates all previously issued links', async () => {
    const token = await requestLink();
    const otherToken = await requestLink();
    expect(otherToken).not.toBe(token);
    const results = await Promise.all(
      [1, 2].map(() =>
        request(app.getHttpServer())
          .post('/v1/auth/reset-password')
          .send({ token, password: 'new-password' }),
      ),
    );
    expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      200, 400,
    ]);
    await request(app.getHttpServer())
      .post('/v1/auth/reset-password')
      .send({ token: otherToken, password: 'other-password' })
      .expect(400);
  });

  it('validates email and new password without sending mail or consuming a valid link', async () => {
    await request(app.getHttpServer())
      .post('/v1/auth/forgot-password')
      .send({ email: 'invalid' })
      .expect(400);
    expect(delivery).not.toHaveBeenCalled();
    const token = await requestLink();
    await request(app.getHttpServer())
      .post('/v1/auth/reset-password')
      .send({ token, password: 'short' })
      .expect(400);
    expect(accounts.replacePassword).not.toHaveBeenCalled();
    await request(app.getHttpServer())
      .post('/v1/auth/reset-password')
      .send({ token, password: 'valid-password' })
      .expect(200);
  });

  it('returns a configuration error when Resend is not configured', async () => {
    config.set('RESEND_API_KEY', '');
    const result = await request(app.getHttpServer())
      .post('/v1/auth/forgot-password')
      .send({ email: account.email })
      .expect(503);
    expect(result.body.code).toBe('AUTH_EMAIL_NOT_CONFIGURED');
    expect(delivery).not.toHaveBeenCalled();
  });

  it('reports delivery failure without exposing provider details or the reset token', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    delivery.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Sender not verified' }), {
        status: 403,
      }),
    );
    const result = await request(app.getHttpServer())
      .post('/v1/auth/forgot-password')
      .send({ email: account.email })
      .expect(503);
    expect(result.body.code).toBe('AUTH_EMAIL_SEND_FAILED');
    expect(JSON.stringify(result.body)).not.toContain('Sender not verified');
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('Resend could not deliver'),
    );
    expect(accounts.replacePassword).not.toHaveBeenCalled();
  });
});
