import {
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { AuthenticationModule, TokenService } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { UsersModule } from '../src/users/users.module.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { JwtAuthProvider } from '../src/auth/jwt-auth.provider.js';

const adminId = 'd51e62ef-6967-493e-b0af-a92ad08805d7';
const userId = 'd51e62ef-6967-493e-b0af-a92ad08805d8';
const records = new Map([
  [
    adminId,
    {
      id: adminId,
      email: 'admin@example.com',
      displayName: 'Admin',
      avatarUrl: null,
      role: 'admin',
    },
  ],
  [
    userId,
    {
      id: userId,
      email: 'user@example.com',
      displayName: 'User',
      avatarUrl: null,
      role: 'user',
    },
  ],
]);

describe('Admin users routes', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let userToken: string;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          accessToken: {
            key: 'visaigon-e2e-secret-with-at-least-32-bytes',
            ttl: '7d',
          },
          refreshToken: false,
        }),
        AuthorizationModule.forRoot(),
        UsersModule,
      ],
      providers: [JwtAuthProvider],
    })
      .overrideProvider(UsersRepository)
      .useValue({
        findById: (id: string) => records.get(id) ?? null,
        listAdmin: () => ({
          items: [...records.values()],
          total: records.size,
        }),
        updateRole: (id: string, role: string) => {
          const user = records.get(id);
          if (!user) return null;
          user.role = role;
          return user;
        },
      })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    const tokens = module.get(TokenService);
    adminToken = (await tokens.issue(adminId)).accessToken;
    userToken = (await tokens.issue(userId)).accessToken;
  });
  afterAll(async () => {
    await app.close();
  });
  it('requires a valid admin token', async () => {
    await request(app.getHttpServer()).get('/users/admin/list').expect(401);
    await request(app.getHttpServer())
      .get('/users/admin/list')
      .set('Authorization', 'Bearer invalid')
      .expect(401);
    await request(app.getHttpServer())
      .get('/users/admin/list')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .patch(`/users/admin/${adminId}/role`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ role: 'user' })
      .expect(403);
    await request(app.getHttpServer())
      .get('/users/admin/list')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.items[0].passwordHash).toBeUndefined();
      });
  });
  it('validates role and id and blocks self demotion', async () => {
    const auth = `Bearer ${adminToken}`;
    await request(app.getHttpServer())
      .patch(`/users/admin/${adminId}/role`)
      .set('Authorization', auth)
      .send({ role: 'user' })
      .expect(403);
    await request(app.getHttpServer())
      .patch('/users/admin/invalid/role')
      .set('Authorization', auth)
      .send({ role: 'user' })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/users/admin/${userId}/role`)
      .set('Authorization', auth)
      .send({ role: 'owner' })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/users/admin/${userId}/role`)
      .set('Authorization', auth)
      .send({ role: 'admin', passwordHash: 'bad' })
      .expect(400);
    await request(app.getHttpServer())
      .get('/users/admin/list?limit=101')
      .set('Authorization', auth)
      .expect(400);
    await request(app.getHttpServer())
      .patch('/users/admin/d51e62ef-6967-493e-b0af-a92ad08805d9/role')
      .set('Authorization', auth)
      .send({ role: 'user' })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/users/admin/${userId}/role`)
      .set('Authorization', auth)
      .send({ role: 'admin' })
      .expect(200);
    await request(app.getHttpServer())
      .get('/users/admin/list')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
  });
});
