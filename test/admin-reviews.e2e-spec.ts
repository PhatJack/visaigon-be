import {
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { AuthenticationModule, TokenService } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { JwtAuthProvider } from '../src/auth/jwt-auth.provider.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { UsersModule } from '../src/users/users.module.js';
import { ReviewsModule } from '../src/reviews/reviews.module.js';
import { ReviewsRepository } from '../src/reviews/reviews.repository.js';

const adminId = 'd51e62ef-6967-493e-b0af-a92ad08805d7';
const userId = 'd51e62ef-6967-493e-b0af-a92ad08805d8';
const reviewId = 'd51e62ef-6967-493e-b0af-a92ad08805d9';
const records = new Map([
  [
    adminId,
    {
      id: adminId,
      role: 'admin',
      email: 'a@example.com',
      displayName: 'Admin',
      avatarUrl: null,
    },
  ],
  [
    userId,
    {
      id: userId,
      role: 'user',
      email: 'u@example.com',
      displayName: 'User',
      avatarUrl: null,
    },
  ],
]);
describe('Admin review routes', () => {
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
        ReviewsModule,
      ],
      providers: [JwtAuthProvider],
    })
      .overrideProvider(UsersRepository)
      .useValue({ findById: (id: string) => records.get(id) ?? null })
      .overrideProvider(ReviewsRepository)
      .useValue({
        listAdmin: () => ({ items: [], total: 0 }),
        deleteAdmin: (id: string) => (id === reviewId ? { id } : null),
        deleteOwned: (id: string, userId: string) =>
          id === reviewId && userId === adminId ? { id } : null,
        updateOwned: (id: string, userId: string, changes: object) =>
          id === reviewId && userId === adminId ? { id, ...changes } : null,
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
  it('protects and validates list and delete routes', async () => {
    await request(app.getHttpServer()).get('/reviews/admin/list').expect(401);
    await request(app.getHttpServer())
      .get('/reviews/admin/list')
      .set('Authorization', 'Bearer invalid')
      .expect(401);
    await request(app.getHttpServer())
      .get('/reviews/admin/list')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/reviews/admin/${reviewId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/reviews/admin/list?rating=6')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
    await request(app.getHttpServer())
      .get('/reviews/admin/list?page=2&rating=5')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.meta).toEqual({
          page: 2,
          limit: 10,
          total: 0,
          totalPages: 0,
        });
      });
    await request(app.getHttpServer())
      .delete('/reviews/admin/invalid')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
    await request(app.getHttpServer())
      .delete(`/reviews/admin/${userId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/reviews/admin/${reviewId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
  it('keeps owner checks on user review updates and deletes', async () => {
    await request(app.getHttpServer())
      .patch(`/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ content: 'test' })
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ content: 'test' })
      .expect(200);
    await request(app.getHttpServer())
      .delete(`/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});
