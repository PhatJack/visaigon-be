import { StandardSchemaValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHmac } from 'node:crypto';
import { AuthenticationModule, PasswordHasher } from '@nestjs/authentication';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AuthModule } from '../src/auth/auth.module.js';
import { UsersRepository } from '../src/users/users.repository.js';

describe('Auth flow (e2e)', () => {
  let app: INestApplication<App>;
  let hasher: PasswordHasher;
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
    async updatePasswordHash(id: string, passwordHash: string) {
      const found = [...records.values()].find((user) => user.id === id);
      if (found) found.passwordHash = passwordHash;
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
        AuthenticationModule.forRoot({
          accessToken: {
            key: 'visaigon-e2e-secret-with-at-least-32-bytes',
            ttl: '15m',
            issuer: 'visaigon-be',
            audience: 'visaigon-fe',
          },
          refreshToken: false,
        }),
        AuthModule,
      ],
    })
      .overrideProvider(UsersRepository)
      .useValue(users)
      .overrideProvider(PasswordHasher)
      .useValue(hasher)
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers, signs in, and uses the bearer token on a protected route', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'reader@example.com',
        password: 'correct-horse-battery',
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body.user.role).toBe('user');
        expect(body.user.displayName).toBe('reader');
        expect(body.user.passwordHash).toBeUndefined();
        expect(body.accessToken).toBeTypeOf('string');
      });

    const signIn = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: 'reader@example.com', password: 'correct-horse-battery' })
      .expect(200);

    await request(app.getHttpServer()).get('/users/me').expect(401);
    await request(app.getHttpServer())
      .get('/users/me')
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
      .get('/users/me')
      .set('Authorization', `Bearer ${content}.${signature}`)
      .expect(401);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${signIn.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.email).toBe('reader@example.com');
        expect(body.passwordHash).toBeUndefined();
      });

    const registered = records.get('reader@example.com')!;
    registered.role = 'admin';
    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${signIn.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.role).toBe('admin'));

    await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: 'reader@example.com', password: 'wrong-password' })
      .expect(401);
  });
});
