import { StandardSchemaValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHmac } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { ApiExceptionFilter } from '../src/common/response/api-exception.filter.js';
import {
  AuthenticationModule,
  AuthenticationStorage,
  InMemoryRefreshTokenStore,
  PasswordHasher,
} from '@nestjs/authentication';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AuthModule } from '../src/auth/auth.module.js';
import { API_PREFIX } from '../src/common/api-prefix.js';
import { serverTiming } from '../src/common/response/server-timing.middleware.js';
import { DrizzleRefreshTokenStore } from '../src/auth/drizzle-refresh-token.store.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { GoogleIdentitiesRepository } from '../src/auth/google-identities.repository.js';
import { PasswordResetRepository } from '../src/auth/password-reset.repository.js';

describe('Auth flow (e2e)', () => {
  let app: INestApplication<App>;
  let hasher: PasswordHasher;
  const refreshTokenStore = new InMemoryRefreshTokenStore();
  const records = new Map<string, Record<string, unknown>>();
  const users = {
    async create(input: {
      email: string;
      displayName: string;
      passwordHash: string;
    }) {
      const user = {
        id: 'd51e62ef-6967-493e-b0af-a92ad08805d7',
        email: input.email,
        displayName: input.displayName,
        avatarUrl: null,
        role: 'user',
        passwordHash: input.passwordHash,
      };
      records.set(input.email, user);
      const { passwordHash: _passwordHash, ...publicUser } = user;
      return publicUser;
    },
    async findCredentials(email: string) {
      return records.get(email) ?? null;
    },
    async updatePasswordHash(id: string, passwordHash: string, previousHash: string) {
      const found = [...records.values()].find((user) => user.id === id);
      if (found?.passwordHash === previousHash) found.passwordHash = passwordHash;
    },
    async findById(id: string) {
      const user = [...records.values()].find((record) => record.id === id);
      if (!user) return null;
      const { passwordHash: _passwordHash, ...publicUser } = user;
      return publicUser;
    },
    async updateProfile() {
      return null;
    },
  };

  beforeAll(async () => {
    hasher = new PasswordHasher({ logN: 10 });
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ REFRESH_TOKEN_TTL_MS: '2592000000' })],
        }),
        AuthenticationModule.forRoot({
          accessToken: {
            key: 'visaigon-e2e-secret-with-at-least-32-bytes',
            ttl: '7d',
            issuer: 'visaigon-be',
            audience: 'visaigon-fe',
          },
          refreshToken: { ttl: '30d', absoluteTtl: '30d' },
        }),
        AuthModule,
      ],
    })
      .overrideProvider(UsersRepository)
      .useValue(users)
      .overrideProvider(GoogleIdentitiesRepository)
      .useValue({ resolveUser: vi.fn() })
      .overrideProvider(PasswordResetRepository)
      .useValue({})
      .overrideProvider(PasswordHasher)
      .useValue(hasher)
      .overrideProvider(DrizzleRefreshTokenStore)
      .useValue(refreshTokenStore)
      .compile();

    module
      .get(AuthenticationStorage)
      .registerSource({ refreshTokens: refreshTokenStore });
    app = module.createNestApplication();
    app.use(serverTiming);
    app.setGlobalPrefix(API_PREFIX);
    app.useGlobalFilters(new ApiExceptionFilter());
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers, signs in, and uses the HttpOnly cookie on a protected route', async () => {
    await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send({
        email: 'reader@example.com',
        password: 'correct-horse-battery',
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body.user.role).toBe('user');
        expect(body.user.displayName).toBe('reader');
        expect(body.user.passwordHash).toBeUndefined();
      });

    const signIn = await request(app.getHttpServer())
      .post('/v1/auth/sign-in')
      .send({ email: 'reader@example.com', password: 'correct-horse-battery' })
      .expect(200);
    const signInCookies = signIn.headers['set-cookie'] as unknown as string[];
    expect(records.get('reader@example.com')?.passwordHash).toMatch(/^\$2b\$12\$/);
    const timings = Object.fromEntries(
      (signIn.headers['server-timing'] as string).split(', ').map((metric) => {
        const [name, duration] = metric.split(';dur=');
        return [name, Number(duration)];
      }),
    );
    expect(Object.keys(timings)).toEqual([
      'auth_lookup', 'auth_verify', 'auth_rehash', 'auth_issue', 'auth_total', 'app_total',
    ]);
    expect(Object.values(timings).every((duration) => Number.isFinite(duration) && duration >= 0)).toBe(true);
    expect(timings.auth_total).toBeGreaterThanOrEqual(timings.auth_verify);
    expect(timings.app_total).toBeGreaterThanOrEqual(timings.auth_total);
    expect(signIn.body.timings).toBeUndefined();
    const accessTokenCookie = signInCookies
      .find((cookie) => cookie.startsWith('adt_access_token='))
      ?.split(';')[0];
    const refreshTokenCookie = signInCookies
      .find((cookie) => cookie.startsWith('adt_refresh_token='))
      ?.split(';')[0];
    expect(accessTokenCookie).toBeTypeOf('string');
    expect(refreshTokenCookie).toBeTypeOf('string');
    expect(
      signInCookies.find((cookie) => cookie.startsWith('adt_access_token=')),
    ).toContain('Max-Age=604800');
    expect(
      signInCookies.find((cookie) => cookie.startsWith('adt_refresh_token=')),
    ).toContain('Max-Age=2592000');
    expect(signInCookies.find((cookie) => cookie.startsWith('adt_refresh_token='))).toContain('Path=/v1/auth');
    expect(signIn.body.accessToken).toBeUndefined();
    const loginMarker = signInCookies.find((cookie) => cookie.startsWith('isloggedIn='));
    expect(loginMarker).toContain('isloggedIn=true');
    expect(loginMarker).toContain('Path=/');
    expect(loginMarker).toContain('Max-Age=2592000');
    expect(loginMarker).not.toContain('HttpOnly');
    expect(signInCookies.find((cookie) => cookie.startsWith('adt_access_token='))).toContain('HttpOnly');
    expect(signInCookies.find((cookie) => cookie.startsWith('adt_refresh_token='))).toContain('HttpOnly');

    const refreshed = await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .set('Cookie', refreshTokenCookie!)
      .expect(200)
      .expect(({ body }) => expect(body.refreshed).toBe(true));
    const refreshedCookies = refreshed.headers['set-cookie'] as unknown as string[];
    expect(refreshedCookies.some((cookie) => cookie.startsWith('isloggedIn=true;'))).toBe(true);
    const refreshedAccessCookie = refreshedCookies
      .find((cookie) => cookie.startsWith('adt_access_token='))
      ?.split(';')[0];
    const refreshedTokenCookie = refreshedCookies
      .find((cookie) => cookie.startsWith('adt_refresh_token='))
      ?.split(';')[0];
    expect(refreshedAccessCookie).toBeTypeOf('string');
    expect(refreshedTokenCookie).toBeTypeOf('string');

    await request(app.getHttpServer()).get('/v1/users/me').expect(401);
    await request(app.getHttpServer())
      .get('/v1/users/me')
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);

    const encode = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString('base64url');
    const header = encode({ alg: 'HS256', typ: 'JWT' });
    const now = Math.floor(Date.now() / 1000);
    const payload = encode({
      sub: 'd51e62ef-6967-493e-b0af-a92ad08805d7',
      iss: 'visaigon-be',
      aud: 'visaigon-fe',
      iat: now - 20,
      exp: now - 10,
    });
    const content = `${header}.${payload}`;
    const signature = createHmac(
      'sha256',
      'visaigon-e2e-secret-with-at-least-32-bytes',
    )
      .update(content)
      .digest('base64url');
    await request(app.getHttpServer())
      .get('/v1/users/me')
      .set('Authorization', `Bearer ${content}.${signature}`)
      .expect(401);

    await request(app.getHttpServer())
      .get('/v1/users/me')
      .set('Cookie', accessTokenCookie!)
      .expect(200)
      .expect(({ body }) => {
        expect(body.email).toBe('reader@example.com');
        expect(body.passwordHash).toBeUndefined();
      });

    await request(app.getHttpServer())
      .get('/v1/users/me')
      .set('Cookie', refreshedAccessCookie!)
      .expect(200);

    const registered = records.get('reader@example.com')!;
    registered.role = 'admin';
    await request(app.getHttpServer())
      .get('/v1/users/me')
      .set('Cookie', accessTokenCookie!)
      .expect(200)
      .expect(({ body }) => expect(body.role).toBe('admin'));

    await request(app.getHttpServer())
      .post('/v1/auth/sign-in')
      .send({ email: 'reader@example.com', password: 'wrong-password' })
      .expect(401)
      .expect(({ body, headers }) => {
        expect(body.code).toBe('AUTH_INVALID_CREDENTIALS');
        expect(headers['server-timing']).toMatch(/^app_total;dur=\d+\.\d$/);
      });

    await request(app.getHttpServer())
      .post('/v1/auth/sign-in')
      .send({ email: 'unknown@example.com', password: 'wrong-password' })
      .expect(401)
      .expect(({ headers }) => expect(headers['server-timing']).toMatch(/^app_total;dur=\d+\.\d$/));

    await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .set('Cookie', refreshTokenCookie!)
      .expect(401)
      .expect(({ body }) => {
        expect(body.code).toBe('AUTH_REFRESH_TOKEN_REUSED');
      });
    await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .set('Cookie', refreshedTokenCookie!)
      .expect(401)
      .expect(({ body }) => {
        expect(body.code).toBe('AUTH_REFRESH_TOKEN_INVALID');
      });
  });
  it('migrates legacy passwords on sign in while preserving passwords above the bcrypt limit', async () => {
    for (const [email, password] of [
      ['legacy@example.com', 'legacy-password'],
      ['legacy-long@example.com', 'é'.repeat(40)],
    ]) {
      const previousHash = await hasher.hash(password);
      const user = {
        ...records.get('reader@example.com'),
        id: email,
        email,
        passwordHash: previousHash,
      };
      records.set(email, user);
      await request(app.getHttpServer())
        .post('/v1/auth/sign-in')
        .send({ email, password })
        .expect(200);
      if (email === 'legacy@example.com') expect(user.passwordHash).toMatch(/^\$2b\$12\$/);
      else expect(user.passwordHash).toBe(previousHash);
      await request(app.getHttpServer())
        .post('/v1/auth/sign-in')
        .send({ email, password })
        .expect(200);
    }
    await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send({ email: 'too-long@example.com', password: 'é'.repeat(37) })
      .expect(400);
    expect(records.has('too-long@example.com')).toBe(false);
  });

  it('refreshes using the browser cookie path under v1', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/v1/auth/sign-in')
      .send({ email: 'reader@example.com', password: 'correct-horse-battery' })
      .expect(200);
    await agent.post('/v1/auth/refresh').expect(200);
    await request(app.getHttpServer()).post('/auth/sign-in').expect(404);
  });

  it('clears the renamed token cookies on sign out', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/v1/auth/sign-in')
      .send({ email: 'reader@example.com', password: 'correct-horse-battery' })
      .expect(200);
    const response = await agent.post('/v1/auth/sign-out').expect(200);
    const cookies = response.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((cookie) => cookie.startsWith('adt_access_token=;'))).toBe(true);
    expect(cookies.some((cookie) => cookie.startsWith('adt_refresh_token=;'))).toBe(true);
    expect(cookies.some((cookie) => cookie.startsWith('isloggedIn=;'))).toBe(true);
    await agent.get('/v1/users/me').expect(401);
    await agent.post('/v1/auth/refresh').expect(401);
  });

  it('clears the login marker when the refresh token is missing or invalid', async () => {
    for (const cookie of ['isloggedIn=true', 'adt_refresh_token=invalid; isloggedIn=true']) {
      const response = await request(app.getHttpServer())
        .post('/v1/auth/refresh')
        .set('Cookie', cookie)
        .expect(401);
      const cookies = response.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((value) => value.startsWith('isloggedIn=;'))).toBe(true);
    }
  });

});
