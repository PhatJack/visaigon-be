import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TokenService } from '@nestjs/authentication';
import { createHash } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AuthController } from '../src/auth/auth.controller.js';
import { AuthService } from '../src/auth/auth.service.js';
import { GoogleAuthService, GOOGLE_OAUTH_TTL_MS } from '../src/auth/google-auth.service.js';
import { GoogleEmailConflictError, GoogleIdentitiesRepository } from '../src/auth/google-identities.repository.js';

describe('Google authorization code sign-in (e2e)', () => {
  let app: INestApplication<App>;
  let profile: Record<string, unknown>;
  const identities = { resolveUser: vi.fn() };
  const tokens = { issue: vi.fn() };
  const exchange = vi.spyOn(OAuth2Client.prototype, 'getToken');
  const verify = vi.spyOn(OAuth2Client.prototype, 'verifyIdToken');

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        GoogleAuthService,
        { provide: AuthService, useValue: {} },
        { provide: GoogleIdentitiesRepository, useValue: identities },
        { provide: TokenService, useValue: tokens },
        { provide: ConfigService, useValue: new ConfigService({
          APP_URL: 'http://localhost:3000',
          GOOGLE_CLIENT_ID: 'test-client.apps.googleusercontent.com',
          GOOGLE_CLIENT_SECRET: 'test-secret',
          GOOGLE_CALLBACK_URL: 'http://localhost:3000/v1/auth/google/callback',
          JWT_SECRET: 'google-test-secret-with-at-least-32-bytes',
          REFRESH_TOKEN_TTL_MS: '2592000000',
        }) },
      ],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('v1');
    await app.init();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    profile = { sub: 'google-subject', email: 'Reader@Example.com', email_verified: true, name: 'Reader' };
    exchange.mockResolvedValue({ tokens: { id_token: 'verified-by-google-sdk' } } as never);
    verify.mockResolvedValue({ getPayload: () => profile } as never);
    identities.resolveUser.mockResolvedValue('local-user');
    tokens.issue.mockResolvedValue({ accessToken: 'access-token', refreshToken: 'refresh-token', expiresIn: 3600 });
  });

  afterAll(async () => {
    await app.close();
    vi.restoreAllMocks();
  });

  async function start() {
    const response = await request(app.getHttpServer()).get('/v1/auth/google').expect(302);
    const url = new URL(response.headers.location);
    const cookies = response.headers['set-cookie'] as unknown as string[];
    const cookie = cookies.find((value) => value.startsWith('adt_google_oauth='))!;
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/v1/auth/google');
    expect(response.headers['cache-control']).toBe('no-store');
    const pair = cookie.split(';')[0];
    const encoded = decodeURIComponent(pair.slice(pair.indexOf('=') + 1));
    const transaction = JSON.parse(Buffer.from(encoded.split('.')[0], 'base64url').toString());
    profile.nonce = transaction.nonce;
    return { url, pair, transaction };
  }

  it('binds a PKCE login to the browser and issues existing auth cookies after Google verification', async () => {
    const { url, pair, transaction } = await start();
    expect(url.origin).toBe('https://accounts.google.com');
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:3000/v1/auth/google/callback');
    expect(url.searchParams.get('scope')).toBe('openid email profile');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBe(createHash('sha256').update(transaction.verifier).digest('base64url'));

    const result = await request(app.getHttpServer()).get('/v1/auth/google/callback')
      .query({ state: transaction.state, code: 'google-code' }).set('Cookie', pair).expect(302);
    expect(exchange).toHaveBeenCalledWith(expect.objectContaining({ code: 'google-code', codeVerifier: transaction.verifier }));
    expect(verify).toHaveBeenCalledWith({ idToken: 'verified-by-google-sdk', audience: 'test-client.apps.googleusercontent.com' });
    expect(identities.resolveUser).toHaveBeenCalledWith({ subject: 'google-subject', email: 'reader@example.com', displayName: 'Reader' });
    expect(tokens.issue).toHaveBeenCalledWith('local-user', { method: 'google' });
    expect(result.headers.location).toBe('http://localhost:3000/');
    const cookies = result.headers['set-cookie'] as unknown as string[];
    expect(cookies).toEqual(expect.arrayContaining([
      expect.stringContaining('adt_access_token=access-token;'),
      expect.stringContaining('adt_refresh_token=refresh-token;'),
      expect.stringContaining('isloggedIn=true;'),
      expect.stringContaining('adt_google_oauth=;'),
    ]));
  });

  it.each(['missing-cookie', 'tampered-cookie', 'wrong-state', 'expired', 'cancelled', 'array-code'])(
    'rejects %s before exchanging any code', async (scenario) => {
      const { pair, transaction } = await start();
      let cookie = pair;
      const query: Record<string, unknown> = { state: transaction.state, code: 'google-code' };
      if (scenario === 'missing-cookie') cookie = '';
      if (scenario === 'tampered-cookie') cookie += 'x';
      if (scenario === 'wrong-state') query.state = 'another-browser';
      if (scenario === 'expired') vi.spyOn(Date, 'now').mockReturnValue(Date.now() + GOOGLE_OAUTH_TTL_MS + 1);
      if (scenario === 'cancelled') query.error = 'access_denied';
      if (scenario === 'array-code') query.code = ['code-a', 'code-b'];
      try {
        const result = await request(app.getHttpServer()).get('/v1/auth/google/callback')
          .query(query).set('Cookie', cookie).expect(302);
        expect(result.headers.location).toBe('http://localhost:3000/login?google_error=failed');
        expect(exchange).not.toHaveBeenCalled();
        expect(tokens.issue).not.toHaveBeenCalled();
      } finally {
        if (scenario === 'expired') vi.spyOn(Date, 'now').mockRestore();
      }
    },
  );

  it.each(['nonce', 'email', 'signature', 'token-exchange'])(
    'does not create an identity or session for invalid %s', async (scenario) => {
      const { pair, transaction } = await start();
      if (scenario === 'nonce') profile.nonce = 'wrong-nonce';
      if (scenario === 'email') profile.email_verified = false;
      if (scenario === 'signature') verify.mockRejectedValueOnce(new Error('invalid signature'));
      if (scenario === 'token-exchange') exchange.mockRejectedValueOnce(new Error('Google unavailable'));
      await request(app.getHttpServer()).get('/v1/auth/google/callback')
        .query({ state: transaction.state, code: 'google-code' }).set('Cookie', pair).expect(302);
      expect(identities.resolveUser).not.toHaveBeenCalled();
      expect(tokens.issue).not.toHaveBeenCalled();
    },
  );

  it('explains an existing email conflict without issuing a session', async () => {
    const { pair, transaction } = await start();
    identities.resolveUser.mockRejectedValueOnce(new GoogleEmailConflictError());
    const result = await request(app.getHttpServer()).get('/v1/auth/google/callback')
      .query({ state: transaction.state, code: 'google-code' }).set('Cookie', pair).expect(302);
    expect(result.headers.location).toBe('http://localhost:3000/login?google_error=email_exists');
    expect(tokens.issue).not.toHaveBeenCalled();
    expect(result.headers['set-cookie']).not.toEqual(expect.arrayContaining([expect.stringContaining('adt_access_token=')]));
  });
});
